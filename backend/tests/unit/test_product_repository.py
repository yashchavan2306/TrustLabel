from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.repositories.product_repository import ProductRepository
from app.schemas.product import (
    InternalDataQuality,
    NormalizedProductDocument,
    ProductDetail,
    ProductProvenance,
    ProductSourceDocument,
)


def _sample_docs():
    now = datetime(2026, 12, 5, 12, 0, 0, tzinfo=timezone.utc)
    norm_doc = NormalizedProductDocument(
        id="3017620422003",
        product=ProductDetail(barcode="3017620422003", name="Nutella"),
        source=ProductProvenance(
            product_code="3017620422003",
            fetched_at=now,
            last_modified=None,
        ),
        data_quality=InternalDataQuality(status="partial", missing_fields=[]),
    )
    src_doc = ProductSourceDocument(
        barcode="3017620422003",
        product_code="3017620422003",
        fetched_at=now,
        last_modified=None,
        raw_payload={"code": "3017620422003", "status": 1},
    )
    return now, norm_doc, src_doc


@pytest.mark.asyncio
async def test_product_repository_upserts_and_reads_normalized_and_source_docs():
    now, norm_doc, src_doc = _sample_docs()
    raw_stored = norm_doc.model_dump(by_alias=True, mode="python")
    # Simulate PyMongo returning naive UTC datetime when tz_aware isn't set
    raw_stored["source"]["fetched_at"] = now.replace(tzinfo=None)

    products_coll = MagicMock()
    products_coll.replace_one = AsyncMock()
    products_coll.find_one = AsyncMock(return_value=raw_stored)

    sources_coll = MagicMock()
    sources_coll.replace_one = AsyncMock()

    neg_coll = MagicMock()
    neg_coll.replace_one = AsyncMock()
    neg_coll.find_one = AsyncMock(return_value={"barcode": "8901491101837", "expires_at": now + timedelta(minutes=5)})
    neg_coll.delete_one = AsyncMock()

    mock_db = {
        "products": products_coll,
        "product_sources": sources_coll,
        "product_not_found_cache": neg_coll,
    }

    repo = ProductRepository(mock_db)  # type: ignore[arg-type]
    await repo.upsert_product(norm_doc)
    await repo.upsert_product_source(src_doc)
    loaded = await repo.get_product("3017620422003")

    products_coll.replace_one.assert_awaited_once()
    sources_coll.replace_one.assert_awaited_once()
    assert loaded is not None
    assert loaded.id == "3017620422003"
    assert loaded.source.fetched_at.tzinfo == timezone.utc

    await repo.set_negative_cache("8901491101837", now + timedelta(minutes=5))
    assert await repo.is_negatively_cached("8901491101837", now) is True
    assert await repo.is_negatively_cached("8901491101837", now + timedelta(minutes=10)) is False
    await repo.clear_negative_cache("8901491101837")
    neg_coll.delete_one.assert_awaited_once_with({"barcode": "8901491101837"})
