"""Async HTTP client for Open Food Facts API v2."""

import asyncio
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import Settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)

OFF_REQUESTED_FIELDS = ",".join(
    [
        "code",
        "product_name",
        "product_name_en",
        "brands",
        "categories",
        "categories_tags",
        "image_front_url",
        "image_url",
        "ingredients_text",
        "ingredients_text_en",
        "ingredients",
        "nutriments",
        "nutrition_data_per",
        "serving_size",
        "allergens",
        "allergens_tags",
        "traces",
        "traces_tags",
        "states_tags",
        "last_modified_t",
    ]
)


@dataclass(frozen=True)
class OFFFetchResult:
    """Raw product payload and provenance timestamps retrieved from Open Food Facts."""

    product_code: str
    raw_payload: dict[str, Any]
    fetched_at: datetime
    last_modified: datetime | None


class OpenFoodFactsClient:
    """Bounded, retry-aware Open Food Facts API v2 client."""

    def __init__(
        self,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._base_url = settings.OPEN_FOOD_FACTS_BASE_URL.rstrip("/")
        self._timeout = httpx.Timeout(settings.OPEN_FOOD_FACTS_TIMEOUT_SECONDS)
        self._max_retries = max(0, settings.OPEN_FOOD_FACTS_MAX_RETRIES)
        self._backoff_seconds = max(0.0, settings.OPEN_FOOD_FACTS_RETRY_BACKOFF_SECONDS)
        self._external_client = http_client

    def _build_headers(self) -> dict[str, str]:
        user_agent = (self._settings.OPEN_FOOD_FACTS_USER_AGENT or "").strip()
        if not user_agent:
            raise ValueError("OPEN_FOOD_FACTS_USER_AGENT must be configured.")
        return {
            "User-Agent": user_agent,
            "Accept": "application/json",
        }

    async def fetch_product(self, barcode: str) -> OFFFetchResult | None:
        """Fetch product metadata from Open Food Facts API v2.

        Returns None when Open Food Facts confirms the product does not exist
        (HTTP 404 or status == 0). Never retries on 404.
        Raises AppException(429) on rate limit and AppException(502) on transient/upstream failure.
        """
        url = f"{self._base_url}/api/v2/product/{barcode}.json"
        params = {"fields": OFF_REQUESTED_FIELDS}
        headers = self._build_headers()

        owns_client = self._external_client is None
        client = self._external_client or httpx.AsyncClient(timeout=self._timeout)

        try:
            return await self._execute_with_retries(client, url, params, headers, barcode)
        finally:
            if owns_client:
                await client.aclose()

    async def _execute_with_retries(
        self,
        client: httpx.AsyncClient,
        url: str,
        params: dict[str, str],
        headers: dict[str, str],
        barcode: str,
    ) -> OFFFetchResult | None:
        last_error: str | None = None

        for attempt in range(self._max_retries + 1):
            try:
                response = await client.get(
                    url,
                    params=params,
                    headers=headers,
                    timeout=self._timeout,
                )
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_error = type(exc).__name__
                logger.warning(
                    "OFF request failed (attempt %d/%d, barcode=%s, error=%s)",
                    attempt + 1,
                    self._max_retries + 1,
                    barcode,
                    last_error,
                )
                if attempt < self._max_retries:
                    await asyncio.sleep(self._backoff_seconds * (2**attempt))
                    continue
                raise AppException(
                    code="source_unavailable",
                    message="Open Food Facts API is temporarily unavailable.",
                    status_code=502,
                    details={"reason": last_error},
                ) from exc

            if response.status_code == 404:
                return None

            if response.status_code == 429:
                raise AppException(
                    code="rate_limited",
                    message="Open Food Facts rate limit exceeded.",
                    status_code=429,
                )

            if response.status_code >= 500:
                last_error = f"http_{response.status_code}"
                logger.warning(
                    "OFF upstream %d (attempt %d/%d, barcode=%s)",
                    response.status_code,
                    attempt + 1,
                    self._max_retries + 1,
                    barcode,
                )
                if attempt < self._max_retries:
                    await asyncio.sleep(self._backoff_seconds * (2**attempt))
                    continue
                raise AppException(
                    code="source_unavailable",
                    message="Open Food Facts API returned an upstream error.",
                    status_code=502,
                    details={"status_code": response.status_code},
                )

            if response.status_code >= 400:
                raise AppException(
                    code="source_unavailable",
                    message="Unexpected error response from Open Food Facts.",
                    status_code=502,
                    details={"status_code": response.status_code},
                )

            try:
                payload = response.json()
            except ValueError as exc:
                raise AppException(
                    code="source_unavailable",
                    message="Open Food Facts returned invalid JSON.",
                    status_code=502,
                ) from exc

            if not isinstance(payload, dict) or payload.get("status") == 0 or not isinstance(payload.get("product"), dict):
                return None

            product = payload["product"]
            fetched_at = datetime.now(timezone.utc)
            last_modified = _parse_unix_timestamp(product.get("last_modified_t"))
            product_code = str(payload.get("code") or product.get("code") or barcode)

            return OFFFetchResult(
                product_code=product_code,
                raw_payload=payload,
                fetched_at=fetched_at,
                last_modified=last_modified,
            )

        raise AppException(
            code="source_unavailable",
            message="Open Food Facts API is temporarily unavailable.",
            status_code=502,
            details={"reason": last_error},
        )


def _parse_unix_timestamp(raw_ts: Any) -> datetime | None:
    if raw_ts is None or isinstance(raw_ts, bool):
        return None
    try:
        return datetime.fromtimestamp(float(raw_ts), tz=timezone.utc)
    except (TypeError, ValueError, OSError):
        return None
