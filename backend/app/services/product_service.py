"""Cache-first product lookup service coordinating MongoDB and Open Food Facts."""

import asyncio
from datetime import datetime, timedelta, timezone

from app.core.config import Settings
from app.core.exceptions import AppException
from app.repositories.product_repository import ProductRepository
from app.schemas.comparison import ProductSearchItem, ProductSearchResponse
from app.schemas.product import (
    DataQualityInfo,
    NormalizedProductDocument,
    ProductLookupResponse,
    ProductSourceDocument,
    ProductSourceInfo,
)
from app.services.barcode import validate_barcode
from app.services.normalization_service import (
    SCHEMA_VERSION,
    normalize_openfoodfacts_product,
)
from app.services.openfoodfacts_service import OpenFoodFactsClient


_DEFAULT_IN_FLIGHT: dict[str, asyncio.Task[ProductLookupResponse]] = {}


class ProductService:
    """Orchestrates validation, cache-first lookup, negative caching, and OFF refresh."""

    def __init__(
        self,
        repository: ProductRepository,
        off_client: OpenFoodFactsClient,
        settings: Settings,
        in_flight: dict[str, asyncio.Task[ProductLookupResponse]] | None = None,
    ) -> None:
        self._repo = repository
        self._off = off_client
        self._settings = settings
        self._in_flight = in_flight if in_flight is not None else _DEFAULT_IN_FLIGHT

    async def get_product(self, raw_barcode: str) -> ProductLookupResponse:
        barcode = validate_barcode(raw_barcode)
        now = datetime.now(timezone.utc)

        cached = await self._repo.get_product(barcode)
        if cached is not None and self._is_fresh(cached, now):
            return self._to_response(cached, status="found", freshness_warning=None)

        if cached is None and await self._repo.is_negatively_cached(barcode, now):
            raise AppException(
                code="product_not_found",
                message=f"Product '{barcode}' was not found.",
                status_code=404,
            )

        existing_task = self._in_flight.get(barcode)
        if existing_task is not None:
            return await asyncio.shield(existing_task)

        task = asyncio.create_task(self._refresh_from_source(barcode, cached, now))
        self._in_flight[barcode] = task
        try:
            return await asyncio.shield(task)
        finally:
            if self._in_flight.get(barcode) is task:
                self._in_flight.pop(barcode, None)

    def _is_fresh(self, doc: NormalizedProductDocument, now: datetime) -> bool:
        ttl = max(0, self._settings.PRODUCT_CACHE_TTL_SECONDS)
        age_seconds = (now - doc.source.fetched_at).total_seconds()
        return age_seconds <= ttl

    async def _refresh_from_source(
        self,
        barcode: str,
        cached: NormalizedProductDocument | None,
        now: datetime,
    ) -> ProductLookupResponse:
        try:
            off_result = await self._off.fetch_product(barcode)
        except AppException as exc:
            if exc.code in ("source_unavailable", "rate_limited") and cached is not None:
                return self._to_response(
                    cached,
                    status="stale",
                    freshness_warning=(
                        "Showing cached product data because Open Food Facts is temporarily unavailable."
                    ),
                )
            raise

        if off_result is None:
            if cached is not None:
                return self._to_response(
                    cached,
                    status="stale",
                    freshness_warning=(
                        "Product could not be re-verified with Open Food Facts; showing previously cached data."
                    ),
                )
            expires_at = now + timedelta(seconds=max(0, self._settings.NEGATIVE_CACHE_TTL_SECONDS))
            await self._repo.set_negative_cache(barcode, expires_at)
            raise AppException(
                code="product_not_found",
                message=f"Product '{barcode}' was not found.",
                status_code=404,
            )

        source_doc = ProductSourceDocument(
            source="open_food_facts",
            barcode=barcode,
            product_code=off_result.product_code,
            fetched_at=off_result.fetched_at,
            last_modified=off_result.last_modified,
            verification_status="source_record",
            raw_payload=off_result.raw_payload,
            schema_version=SCHEMA_VERSION,
        )
        await self._repo.upsert_product_source(source_doc)

        normalized_doc = normalize_openfoodfacts_product(
            barcode=barcode,
            raw_payload=off_result.raw_payload,
            fetched_at=off_result.fetched_at,
        )
        await self._repo.upsert_product(normalized_doc)
        await self._repo.clear_negative_cache(barcode)

        return self._to_response(normalized_doc, status="found", freshness_warning=None)

    async def search_products(
        self,
        query: str,
        page: int = 1,
        page_size: int = 20,
    ) -> ProductSearchResponse:
        cleaned = query.strip()
        if not cleaned:
            raise AppException(
                code="validation_error",
                message="Search query 'q' must not be blank.",
                status_code=422,
            )
        docs, total = await self._repo.search_products(
            query=cleaned,
            page=page,
            page_size=page_size,
        )
        return ProductSearchResponse(
            items=[
                ProductSearchItem(
                    barcode=doc.product.barcode,
                    name=doc.product.name,
                    brand=doc.product.brand,
                    image_url=doc.product.image_url,
                )
                for doc in docs
            ],
            page=page,
            page_size=page_size,
            total=total,
        )

    @staticmethod
    def _to_response(
        doc: NormalizedProductDocument,
        status: str,
        freshness_warning: str | None,
    ) -> ProductLookupResponse:
        return ProductLookupResponse(
            status=status,  # type: ignore[arg-type]
            freshness_warning=freshness_warning,
            product=doc.product,
            source=ProductSourceInfo(
                name=doc.source.name,
                fetched_at=doc.source.fetched_at,
                last_modified=doc.source.last_modified,
                verification_status=doc.source.verification_status,
                reviewer_id=doc.source.reviewer_id,
                submission_id=doc.source.submission_id,
            ),
            data_quality=DataQualityInfo(
                status=doc.data_quality.status,
                missing_fields=doc.data_quality.missing_fields,
            ),
        )
