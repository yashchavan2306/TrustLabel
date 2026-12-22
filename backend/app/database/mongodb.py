"""MongoDB client, index initialization, and health check.

Driver choice justification (async vs sync):
We use PyMongo's native asynchronous API (`pymongo.AsyncMongoClient`) rather than
blocking synchronous `MongoClient` or the deprecated `motor` package (which entered
maintenance-only mode in 2025 and reached EOL in 2026). Because FastAPI endpoints
run inside an `asyncio` event loop and already perform async HTTP I/O (`httpx`)
and async PostgreSQL I/O (`SQLAlchemy + psycopg`), native `AsyncMongoClient`
executes MongoDB wire-protocol operations directly as non-blocking coroutines
without offloading calls to thread pools or stalling concurrent requests.
"""

import asyncio
import logging
from typing import Any, Literal

from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.core.config import Settings

logger = logging.getLogger(__name__)

_mongo_client: AsyncMongoClient[dict[str, Any]] | None = None
_mongo_db_name: str = "food_intelligence"


async def ensure_mongodb_indexes(db: AsyncDatabase[dict[str, Any]]) -> None:
    """Create required MongoDB collections and indexes idempotently on startup.

    Note: MongoDB automatically enforces a unique primary index on `_id` for every
    collection; for `products`, `_id` stores the validated barcode/GTIN string.
    """
    products = db["products"]
    await products.create_index([("source.fetched_at", 1)], name="idx_products_fetched_at")
    await products.create_index([("product.categories", 1)], name="idx_products_categories")
    await products.create_index(
        [("product.name", "text"), ("product.brand", "text"), ("product.categories", "text")],
        name="idx_products_text_search",
    )

    product_sources = db["product_sources"]
    await product_sources.create_index(
        [("source", 1), ("barcode", 1)],
        unique=True,
        name="uq_product_sources_source_barcode",
    )
    await product_sources.create_index(
        [("fetched_at", -1)],
        name="idx_product_sources_fetched_at",
    )

    negative_cache = db["product_not_found_cache"]
    await negative_cache.create_index(
        [("barcode", 1)],
        unique=True,
        name="uq_negative_cache_barcode",
    )
    await negative_cache.create_index(
        [("expires_at", 1)],
        expireAfterSeconds=0,
        name="ttl_negative_cache_expires_at",
    )


async def init_mongodb(settings: Settings) -> AsyncMongoClient[dict[str, Any]] | None:
    """Initialize the async MongoDB client and ensure startup indexes exist."""
    global _mongo_client, _mongo_db_name

    _mongo_db_name = settings.MONGODB_DATABASE
    if not settings.MONGODB_URI:
        logger.info("MONGODB_URI is not configured; MongoDB client disabled.")
        _mongo_client = None
        return None

    client: AsyncMongoClient[dict[str, Any]] = AsyncMongoClient(
        settings.MONGODB_URI,
        tz_aware=True,
        serverSelectionTimeoutMS=2000,
        connectTimeoutMS=2000,
    )
    _mongo_client = client

    try:
        db = client.get_database(_mongo_db_name)
        await ensure_mongodb_indexes(db)
        logger.info("MongoDB indexes ensured on database '%s'.", _mongo_db_name)
    except (TimeoutError, PyMongoError, OSError) as exc:
        logger.warning("MongoDB unreachable during startup index setup: %s", type(exc).__name__)

    return _mongo_client


async def close_mongodb() -> None:
    """Close the MongoDB client cleanly on application shutdown."""
    global _mongo_client
    if _mongo_client is not None:
        await _mongo_client.aclose()
        _mongo_client = None


def get_mongo_client() -> AsyncMongoClient[dict[str, Any]] | None:
    """Return the active AsyncMongoClient instance, if configured."""
    return _mongo_client


def get_mongo_db() -> AsyncDatabase[dict[str, Any]] | None:
    """Return the configured MongoDB AsyncDatabase handle, if available."""
    if _mongo_client is None:
        return None
    return _mongo_client.get_database(_mongo_db_name)


async def check_mongodb_health(timeout_seconds: float = 1.5) -> Literal["ok", "unavailable"]:
    """Ping MongoDB without raising so /health always succeeds safely."""
    if _mongo_client is None:
        return "unavailable"

    try:
        await asyncio.wait_for(
            _mongo_client.admin.command("ping"),
            timeout=timeout_seconds,
        )
        return "ok"
    except (TimeoutError, PyMongoError, OSError) as exc:
        logger.debug("MongoDB health check failed: %s", type(exc).__name__)
        return "unavailable"
