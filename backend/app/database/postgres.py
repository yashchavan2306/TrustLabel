"""PostgreSQL async SQLAlchemy 2.x engine, session dependency, and health check."""

import asyncio
import logging
from collections.abc import AsyncGenerator
from typing import Literal

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import Settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)

_engine: AsyncEngine | None = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def init_postgres(settings: Settings) -> AsyncEngine | None:
    """Initialize the SQLAlchemy 2.x async engine and session factory."""
    global _engine, _session_factory

    if not settings.POSTGRES_DATABASE_URL:
        logger.info("POSTGRES_DATABASE_URL is not configured; PostgreSQL engine disabled.")
        _engine = None
        _session_factory = None
        return None

    _engine = create_async_engine(
        settings.POSTGRES_DATABASE_URL,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 2},
    )
    _session_factory = async_sessionmaker(
        bind=_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    return _engine


async def close_postgres() -> None:
    """Dispose the PostgreSQL async engine on application shutdown."""
    global _engine, _session_factory
    if _engine is not None:
        await _engine.dispose()
    _engine = None
    _session_factory = None


def get_postgres_engine() -> AsyncEngine | None:
    """Return the active async SQLAlchemy engine, if configured."""
    return _engine


def get_session_factory() -> async_sessionmaker[AsyncSession] | None:
    """Return the active async session factory, if configured."""
    return _session_factory


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency yielding an AsyncSession per request."""
    if _session_factory is None:
        raise AppException(
            code="database_unavailable",
            message="PostgreSQL database is not configured.",
            status_code=503,
        )
    async with _session_factory() as session:
        yield session


async def check_postgres_health(timeout_seconds: float = 1.5) -> Literal["ok", "unavailable"]:
    """Execute a lightweight SELECT 1 check without raising on failure."""
    if _engine is None:
        return "unavailable"

    async def _ping() -> None:
        assert _engine is not None
        async with _engine.connect() as conn:
            await conn.execute(text("SELECT 1"))

    try:
        await asyncio.wait_for(_ping(), timeout=timeout_seconds)
        return "ok"
    except (TimeoutError, SQLAlchemyError, OSError) as exc:
        logger.debug("PostgreSQL health check failed: %s", type(exc).__name__)
        return "unavailable"
