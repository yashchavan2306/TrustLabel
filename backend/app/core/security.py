"""Supabase Auth JWT verification using current asymmetric signing keys (JWKS).

Verifies access tokens locally against `{SUPABASE_URL}/auth/v1/.well-known/jwks.json`
using PyJWT (`RS256` / `ES256`) with async non-blocking JWKS fetching and caching.
Never assumes a legacy shared JWT secret and never logs raw tokens.
"""

import logging
import time
from typing import Any

import httpx
import jwt
from fastapi import Depends, Request
from jwt import PyJWKSet
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)

ALLOWED_JWT_ALGORITHMS = ["ES256", "RS256"]


class AuthenticatedClaims(BaseModel):
    auth_user_id: str
    email: str | None = None
    role: str | None = None
    is_admin: bool = False


class SupabaseJWTVerifier:
    """Async JWKS-backed verifier for Supabase Auth JWTs."""

    def __init__(
        self,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._external_client = http_client
        self._cached_jwk_set: PyJWKSet | None = None
        self._cache_expires_at: float = 0.0

    def _jwks_url(self) -> str:
        base = (self._settings.SUPABASE_URL or "").strip().rstrip("/")
        if not base:
            raise AppException(
                code="unauthorized",
                message="Authentication is not configured.",
                status_code=401,
            )
        return f"{base}/auth/v1/.well-known/jwks.json"

    def _issuer(self) -> str:
        base = (self._settings.SUPABASE_URL or "").strip().rstrip("/")
        return f"{base}/auth/v1"

    async def _fetch_jwks(self, force_refresh: bool = False) -> PyJWKSet:
        now = time.monotonic()
        if not force_refresh and self._cached_jwk_set is not None and now < self._cache_expires_at:
            return self._cached_jwk_set

        url = self._jwks_url()
        owns_client = self._external_client is None
        client = self._external_client or httpx.AsyncClient(timeout=httpx.Timeout(5.0))
        try:
            response = await client.get(url, headers={"Accept": "application/json"})
            response.raise_for_status()
            data = response.json()
            jwk_set = PyJWKSet.from_dict(data)
        except AppException:
            raise
        except Exception as exc:
            logger.warning("Failed to fetch Supabase JWKS: %s", type(exc).__name__)
            raise AppException(
                code="unauthorized",
                message="Unable to verify authentication token.",
                status_code=401,
            ) from exc
        finally:
            if owns_client:
                await client.aclose()

        ttl = max(60, self._settings.SUPABASE_JWKS_CACHE_TTL_SECONDS)
        self._cached_jwk_set = jwk_set
        self._cache_expires_at = now + ttl
        return jwk_set

    async def verify_token(self, token: str) -> AuthenticatedClaims:
        if not token or not token.strip():
            raise AppException(
                code="unauthorized",
                message="Missing authentication token.",
                status_code=401,
            )

        try:
            header = jwt.get_unverified_header(token)
        except jwt.PyJWTError as exc:
            raise AppException(
                code="unauthorized",
                message="Invalid authentication token.",
                status_code=401,
            ) from exc

        alg = header.get("alg")
        if alg not in ALLOWED_JWT_ALGORITHMS:
            raise AppException(
                code="unauthorized",
                message="Unsupported token signing algorithm.",
                status_code=401,
            )

        kid = header.get("kid")
        jwk_set = await self._fetch_jwks(force_refresh=False)
        signing_key = self._select_key(jwk_set, kid)

        if signing_key is None:
            # Key may have rotated; refresh JWKS once
            jwk_set = await self._fetch_jwks(force_refresh=True)
            signing_key = self._select_key(jwk_set, kid)

        if signing_key is None:
            raise AppException(
                code="unauthorized",
                message="Signing key for token was not found.",
                status_code=401,
            )

        try:
            payload: dict[str, Any] = jwt.decode(
                token,
                signing_key.key,
                algorithms=ALLOWED_JWT_ALGORITHMS,
                audience=self._settings.SUPABASE_JWT_AUDIENCE,
                issuer=self._issuer(),
                options={"require": ["exp", "sub"]},
            )
        except jwt.PyJWTError as exc:
            logger.info("JWT verification rejected: %s", type(exc).__name__)
            raise AppException(
                code="unauthorized",
                message="Invalid or expired authentication token.",
                status_code=401,
            ) from exc

        sub = payload.get("sub")
        if not isinstance(sub, str) or not sub.strip():
            raise AppException(
                code="unauthorized",
                message="Token subject is missing.",
                status_code=401,
            )

        email = payload.get("email") if isinstance(payload.get("email"), str) else None
        role = payload.get("role") if isinstance(payload.get("role"), str) else None
        app_metadata = payload.get("app_metadata")
        app_role = app_metadata.get("role") if isinstance(app_metadata, dict) else None
        is_admin = (role == "admin") or (app_role == "admin")
        return AuthenticatedClaims(
            auth_user_id=sub.strip(),
            email=email,
            role=role,
            is_admin=is_admin,
        )

    @staticmethod
    def _select_key(jwk_set: PyJWKSet, kid: str | None):
        if kid:
            try:
                return jwk_set[kid]
            except KeyError:
                return None
        if len(jwk_set.keys) == 1:
            return jwk_set.keys[0]
        return None


_verifier_cache: dict[tuple[str | None, str], SupabaseJWTVerifier] = {}


def get_jwt_verifier(settings: Settings = Depends(get_settings)) -> SupabaseJWTVerifier:
    key = (settings.SUPABASE_URL, settings.SUPABASE_JWT_AUDIENCE)
    verifier = _verifier_cache.get(key)
    if verifier is None:
        verifier = SupabaseJWTVerifier(settings=settings)
        _verifier_cache[key] = verifier
    return verifier


def _extract_bearer_token(request: Request) -> str | None:
    auth_header = request.headers.get("Authorization")
    if auth_header is None:
        return None
    parts = auth_header.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise AppException(
            code="unauthorized",
            message="Authorization header must use Bearer token format.",
            status_code=401,
        )
    return parts[1].strip()


async def get_required_claims(
    request: Request,
    verifier: SupabaseJWTVerifier = Depends(get_jwt_verifier),
) -> AuthenticatedClaims:
    token = _extract_bearer_token(request)
    if token is None:
        raise AppException(
            code="unauthorized",
            message="Authentication credentials were not provided.",
            status_code=401,
        )
    return await verifier.verify_token(token)


async def get_optional_claims(
    request: Request,
    verifier: SupabaseJWTVerifier = Depends(get_jwt_verifier),
) -> AuthenticatedClaims | None:
    token = _extract_bearer_token(request)
    if token is None:
        return None
    return await verifier.verify_token(token)


async def require_admin_claims(
    claims: AuthenticatedClaims = Depends(get_required_claims),
) -> AuthenticatedClaims:
    if not claims.is_admin:
        raise AppException(
            code="forbidden",
            message="Administrator privileges are required.",
            status_code=403,
        )
    return claims
