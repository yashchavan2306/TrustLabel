"""Configurable sliding-window rate limiting (in-memory backend, Redis-ready interface)."""

import time
from collections import defaultdict, deque
from collections.abc import Callable
from typing import Protocol

from fastapi import Depends, Request

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException


class RateLimiterBackend(Protocol):
    """Async rate-limiter backend contract (compatible with Redis ZSET/Lua implementation)."""

    async def allow(self, key: str, limit: int, window_seconds: int) -> bool: ...


class InMemorySlidingWindowRateLimiter:
    """Thread/event-loop local sliding-window rate limiter for single-process deployments."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    async def allow(self, key: str, limit: int, window_seconds: int) -> bool:
        if limit <= 0:
            return False
        now = time.monotonic()
        cutoff = now - window_seconds
        bucket = self._buckets[key]
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            return False
        bucket.append(now)
        return True

    def clear(self) -> None:
        self._buckets.clear()


_default_rate_limiter = InMemorySlidingWindowRateLimiter()


def get_rate_limiter() -> RateLimiterBackend:
    """Return active rate limiter backend (swappable to Redis when REDIS_URL is wired)."""
    return _default_rate_limiter


def reset_rate_limiter() -> None:
    _default_rate_limiter.clear()


def _client_key(request: Request, scope: str) -> str:
    client_ip = request.client.host if request.client else "unknown"
    return f"rl:{scope}:{client_ip}"


def rate_limit(scope: str, limit_getter: Callable[[Settings], int], window_seconds: int = 60):
    """FastAPI dependency enforcing per-endpoint rate limits returning contract 429."""

    async def _dependency(
        request: Request,
        settings: Settings = Depends(get_settings),
        limiter: RateLimiterBackend = Depends(get_rate_limiter),
    ) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return
        limit = limit_getter(settings)
        key = _client_key(request, scope)
        allowed = await limiter.allow(key=key, limit=limit, window_seconds=window_seconds)
        if not allowed:
            raise AppException(
                code="rate_limited",
                message=f"Rate limit exceeded for {scope}. Please retry later.",
                status_code=429,
                details={"scope": scope, "retry_after_seconds": window_seconds},
            )

    return _dependency
