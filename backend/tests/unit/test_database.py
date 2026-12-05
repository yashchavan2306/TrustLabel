from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from pymongo.errors import ConnectionFailure

from app.core.config import Settings
from app.core.exceptions import AppException
from app.database import mongodb, postgres


@pytest.mark.asyncio
async def test_mongodb_health_unavailable_when_unconfigured():
    settings = Settings(MONGODB_URI=None)
    await mongodb.init_mongodb(settings)
    assert await mongodb.check_mongodb_health() == "unavailable"


@pytest.mark.asyncio
async def test_mongodb_health_ok_and_unavailable_on_error():
    mock_client = MagicMock()
    mock_client.admin.command = AsyncMock(return_value={"ok": 1.0})
    mock_client.aclose = AsyncMock()
    mock_db = MagicMock()
    mock_db.__getitem__.return_value.create_index = AsyncMock()
    mock_client.get_database.return_value = mock_db

    with patch("app.database.mongodb.AsyncMongoClient", return_value=mock_client):
        settings = Settings(MONGODB_URI="mongodb://localhost:27017", MONGODB_DATABASE="food_intelligence")
        await mongodb.init_mongodb(settings)

        assert await mongodb.check_mongodb_health() == "ok"

        mock_client.admin.command = AsyncMock(side_effect=ConnectionFailure("down"))
        assert await mongodb.check_mongodb_health() == "unavailable"

        await mongodb.close_mongodb()


@pytest.mark.asyncio
async def test_mongodb_startup_tolerates_unreachable_server():
    mock_client = MagicMock()
    mock_db = MagicMock()
    mock_db.__getitem__.return_value.create_index = AsyncMock(side_effect=ConnectionFailure("unreachable"))
    mock_client.get_database.return_value = mock_db
    mock_client.aclose = AsyncMock()

    with patch("app.database.mongodb.AsyncMongoClient", return_value=mock_client):
        settings = Settings(MONGODB_URI="mongodb://localhost:27017")
        client = await mongodb.init_mongodb(settings)
        assert client is mock_client
        await mongodb.close_mongodb()


@pytest.mark.asyncio
async def test_ensure_mongodb_indexes_creates_expected_indexes():
    products_coll = MagicMock()
    products_coll.create_index = AsyncMock()
    sources_coll = MagicMock()
    sources_coll.create_index = AsyncMock()
    neg_cache_coll = MagicMock()
    neg_cache_coll.create_index = AsyncMock()

    mock_db = {
        "products": products_coll,
        "product_sources": sources_coll,
        "product_not_found_cache": neg_cache_coll,
    }

    await mongodb.ensure_mongodb_indexes(mock_db)  # type: ignore[arg-type]

    products_coll.create_index.assert_any_await(
        [("source.fetched_at", 1)],
        name="idx_products_fetched_at",
    )
    products_coll.create_index.assert_any_await(
        [("product.categories", 1)],
        name="idx_products_categories",
    )
    products_coll.create_index.assert_any_await(
        [("product.name", "text"), ("product.brand", "text"), ("product.categories", "text")],
        name="idx_products_text_search",
    )
    assert sources_coll.create_index.await_count == 2
    sources_coll.create_index.assert_any_await(
        [("source", 1), ("barcode", 1)],
        unique=True,
        name="uq_product_sources_source_barcode",
    )
    sources_coll.create_index.assert_any_await(
        [("fetched_at", -1)],
        name="idx_product_sources_fetched_at",
    )
    assert neg_cache_coll.create_index.await_count == 2
    neg_cache_coll.create_index.assert_any_await(
        [("barcode", 1)],
        unique=True,
        name="uq_negative_cache_barcode",
    )
    neg_cache_coll.create_index.assert_any_await(
        [("expires_at", 1)],
        expireAfterSeconds=0,
        name="ttl_negative_cache_expires_at",
    )


@pytest.mark.asyncio
async def test_postgres_health_unavailable_when_unconfigured():
    settings = Settings(POSTGRES_DATABASE_URL=None)
    postgres.init_postgres(settings)
    assert await postgres.check_postgres_health() == "unavailable"


@pytest.mark.asyncio
async def test_postgres_get_db_session_raises_when_unconfigured():
    settings = Settings(POSTGRES_DATABASE_URL=None)
    postgres.init_postgres(settings)

    gen = postgres.get_db_session()
    with pytest.raises(AppException) as exc_info:
        await anext(gen)
    assert exc_info.value.code == "database_unavailable"
    assert exc_info.value.status_code == 503


@pytest.mark.asyncio
async def test_postgres_health_ok_and_error_handling():
    mock_conn = MagicMock()
    mock_conn.execute = AsyncMock(return_value=1)

    mock_ctx = MagicMock()
    mock_ctx.__aenter__ = AsyncMock(return_value=mock_conn)
    mock_ctx.__aexit__ = AsyncMock(return_value=None)

    mock_engine = MagicMock()
    mock_engine.connect.return_value = mock_ctx
    mock_engine.dispose = AsyncMock()

    with patch("app.database.postgres.create_async_engine", return_value=mock_engine):
        settings = Settings(POSTGRES_DATABASE_URL="postgresql+psycopg://u:p@localhost:5432/db")
        postgres.init_postgres(settings)

        assert await postgres.check_postgres_health() == "ok"

        mock_conn.execute = AsyncMock(side_effect=OSError("connection refused"))
        assert await postgres.check_postgres_health() == "unavailable"

        await postgres.close_postgres()
