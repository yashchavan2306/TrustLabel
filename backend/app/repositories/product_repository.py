"""MongoDB repository for normalized products, raw source payloads, and negative cache."""

import logging
from datetime import datetime, timezone
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.schemas.product import NormalizedProductDocument, ProductSourceDocument

logger = logging.getLogger(__name__)


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class ProductRepository:
    """Async MongoDB persistence layer for product documents and provenance."""

    def __init__(self, db: AsyncDatabase[dict[str, Any]] | None) -> None:
        self._db = db

    async def get_product(self, barcode: str) -> NormalizedProductDocument | None:
        if self._db is None:
            return None
        try:
            doc = await self._db["products"].find_one({"_id": barcode})
        except PyMongoError as exc:
            logger.warning("MongoDB get_product failed for %s: %s", barcode, type(exc).__name__)
            return None

        if not doc:
            return None
        parsed = NormalizedProductDocument.model_validate(doc)
        parsed.source.fetched_at = _ensure_utc(parsed.source.fetched_at)
        if parsed.source.last_modified is not None:
            parsed.source.last_modified = _ensure_utc(parsed.source.last_modified)
        return parsed

    async def upsert_product(self, document: NormalizedProductDocument) -> None:
        if self._db is None:
            return
        payload = document.model_dump(by_alias=True, mode="python")
        try:
            await self._db["products"].replace_one(
                {"_id": document.id},
                payload,
                upsert=True,
            )
        except PyMongoError as exc:
            logger.warning("MongoDB upsert_product failed for %s: %s", document.id, type(exc).__name__)

    async def upsert_product_source(self, source_doc: ProductSourceDocument) -> None:
        if self._db is None:
            return
        payload = source_doc.model_dump(mode="python")
        try:
            await self._db["product_sources"].replace_one(
                {"source": source_doc.source, "barcode": source_doc.barcode},
                payload,
                upsert=True,
            )
        except PyMongoError as exc:
            logger.warning(
                "MongoDB upsert_product_source failed for %s: %s",
                source_doc.barcode,
                type(exc).__name__,
            )

    async def is_negatively_cached(self, barcode: str, now: datetime) -> bool:
        if self._db is None:
            return False
        try:
            entry = await self._db["product_not_found_cache"].find_one({"barcode": barcode})
        except PyMongoError as exc:
            logger.warning("MongoDB negative cache read failed for %s: %s", barcode, type(exc).__name__)
            return False

        if not entry or "expires_at" not in entry:
            return False
        expires_at = entry["expires_at"]
        if isinstance(expires_at, datetime):
            return _ensure_utc(expires_at) > _ensure_utc(now)
        return False

    async def set_negative_cache(self, barcode: str, expires_at: datetime) -> None:
        if self._db is None:
            return
        try:
            await self._db["product_not_found_cache"].replace_one(
                {"barcode": barcode},
                {
                    "barcode": barcode,
                    "expires_at": _ensure_utc(expires_at),
                    "cached_at": datetime.now(timezone.utc),
                },
                upsert=True,
            )
        except PyMongoError as exc:
            logger.warning("MongoDB negative cache write failed for %s: %s", barcode, type(exc).__name__)

    async def clear_negative_cache(self, barcode: str) -> None:
        if self._db is None:
            return
        try:
            await self._db["product_not_found_cache"].delete_one({"barcode": barcode})
        except PyMongoError as exc:
            logger.warning("MongoDB negative cache clear failed for %s: %s", barcode, type(exc).__name__)
