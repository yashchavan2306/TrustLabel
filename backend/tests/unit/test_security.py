import json
from datetime import datetime, timedelta, timezone

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from app.core.config import Settings
from app.core.exceptions import AppException
from app.core.security import SupabaseJWTVerifier


def _generate_es256_keypair(kid: str = "key-1"):
    private_key = ec.generate_private_key(ec.SECP256R1())
    public_jwk = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(private_key.public_key()))
    public_jwk["kid"] = kid
    public_jwk["use"] = "sig"
    public_jwk["alg"] = "ES256"
    return private_key, public_jwk


def _make_token(private_key, *, kid="key-1", sub="user-uuid-123", aud="authenticated", iss="https://proj.supabase.co/auth/v1", exp_delta_seconds=300, alg="ES256"):
    now = datetime.now(timezone.utc)
    payload = {
        "sub": sub,
        "email": "alex@example.com",
        "role": "authenticated",
        "aud": aud,
        "iss": iss,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=exp_delta_seconds)).timestamp()),
    }
    return jwt.encode(payload, private_key, algorithm=alg, headers={"kid": kid})


@pytest.mark.asyncio
async def test_verifier_validates_es256_token_and_caches_jwks():
    priv, jwk = _generate_es256_keypair("k1")
    jwks_calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal jwks_calls
        jwks_calls += 1
        assert request.url.path == "/auth/v1/.well-known/jwks.json"
        return httpx.Response(200, json={"keys": [jwk]})

    settings = Settings(SUPABASE_URL="https://proj.supabase.co")
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    verifier = SupabaseJWTVerifier(settings=settings, http_client=client)

    token = _make_token(priv, kid="k1")
    claims1 = await verifier.verify_token(token)
    claims2 = await verifier.verify_token(token)
    await client.aclose()

    assert claims1.auth_user_id == "user-uuid-123"
    assert claims1.email == "alex@example.com"
    assert claims2.auth_user_id == "user-uuid-123"
    assert jwks_calls == 1


@pytest.mark.asyncio
async def test_verifier_rejects_expired_wrong_audience_wrong_issuer_and_hs256():
    priv, jwk = _generate_es256_keypair("k1")

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"keys": [jwk]})

    settings = Settings(SUPABASE_URL="https://proj.supabase.co")
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    verifier = SupabaseJWTVerifier(settings=settings, http_client=client)

    expired = _make_token(priv, kid="k1", exp_delta_seconds=-60)
    wrong_aud = _make_token(priv, kid="k1", aud="wrong-aud")
    wrong_iss = _make_token(priv, kid="k1", iss="https://evil.example.com/auth/v1")
    hs_token = jwt.encode(
        {"sub": "u1", "exp": 9999999999},
        "legacy-shared-secret-minimum-32-bytes-long",
        algorithm="HS256",
    )

    for bad in (expired, wrong_aud, wrong_iss, hs_token, "not.a.jwt"):
        with pytest.raises(AppException) as exc_info:
            await verifier.verify_token(bad)
        assert exc_info.value.code == "unauthorized"
        assert exc_info.value.status_code == 401

    await client.aclose()


@pytest.mark.asyncio
async def test_verifier_refreshes_jwks_on_rotated_kid():
    priv1, jwk1 = _generate_es256_keypair("k1")
    priv2, jwk2 = _generate_es256_keypair("k2")
    serve_rotated = False

    def handler(request: httpx.Request) -> httpx.Response:
        keys = [jwk1, jwk2] if serve_rotated else [jwk1]
        return httpx.Response(200, json={"keys": keys})

    settings = Settings(SUPABASE_URL="https://proj.supabase.co")
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    verifier = SupabaseJWTVerifier(settings=settings, http_client=client)

    # Populate cache with k1 only
    await verifier.verify_token(_make_token(priv1, kid="k1"))
    # Rotate key on server and verify k2 token triggers refresh
    serve_rotated = True
    claims = await verifier.verify_token(_make_token(priv2, kid="k2"))
    await client.aclose()

    assert claims.auth_user_id == "user-uuid-123"
