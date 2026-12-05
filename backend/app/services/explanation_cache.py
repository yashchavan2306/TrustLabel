"""Cache for AI/deterministic product explanations keeping general and personalized keys isolated."""

import time
from typing import Any


class ExplanationCache:
    """TTL cache separating general explanations from user-specific personalized explanations."""

    def __init__(self, ttl_seconds: int = 86400) -> None:
        self._ttl = max(0, ttl_seconds)
        self._store: dict[str, tuple[float, Any]] = {}

    @staticmethod
    def general_key(barcode: str, rule_versions: dict[str, str]) -> str:
        ver = "|".join(f"{k}={rule_versions[k]}" for k in sorted(rule_versions))
        return f"general:{barcode}:{ver}"

    @staticmethod
    def personalized_key(
        user_id: str,
        barcode: str,
        rule_versions: dict[str, str],
        allergy_signature: str,
    ) -> str:
        ver = "|".join(f"{k}={rule_versions[k]}" for k in sorted(rule_versions))
        # Keyed strictly to user_id so personalized explanations are NEVER shared across users
        return f"personal:{user_id}:{barcode}:{ver}:{allergy_signature}"

    def get(self, key: str) -> Any | None:
        if self._ttl <= 0:
            return None
        entry = self._store.get(key)
        if entry is None:
            return None
        expires_at, value = entry
        if time.monotonic() >= expires_at:
            self._store.pop(key, None)
            return None
        return value

    def set(self, key: str, value: Any) -> None:
        if self._ttl <= 0:
            return
        self._store[key] = (time.monotonic() + self._ttl, value)

    def clear(self) -> None:
        self._store.clear()
