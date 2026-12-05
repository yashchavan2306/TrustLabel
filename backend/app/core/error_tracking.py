"""Optional error tracking with strict scrubbing of tokens and personal data."""

import logging
import re
from typing import Any

from app.core.config import Settings

logger = logging.getLogger(__name__)

SENSITIVE_KEYS = frozenset(
    {
        "authorization",
        "token",
        "access_token",
        "refresh_token",
        "secret",
        "password",
        "api_key",
        "apikey",
        "cookie",
        "email",
        "allergies",
        "dietary_preferences",
        "user_allergies",
    }
)

_BEARER_RE = re.compile(r"Bearer\s+[A-Za-z0-9\-_\.=]+", re.IGNORECASE)
_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")


def scrub_sensitive_data(value: Any) -> Any:
    """Recursively redact tokens, credentials, and personal fields from error payloads."""
    if isinstance(value, dict):
        cleaned: dict[str, Any] = {}
        for k, v in value.items():
            if str(k).strip().lower() in SENSITIVE_KEYS:
                cleaned[k] = "[REDACTED]"
            else:
                cleaned[k] = scrub_sensitive_data(v)
        return cleaned

    if isinstance(value, (list, tuple)):
        return [scrub_sensitive_data(item) for item in value]

    if isinstance(value, str):
        redacted = _BEARER_RE.sub("Bearer [REDACTED]", value)
        redacted = _EMAIL_RE.sub("[REDACTED_EMAIL]", redacted)
        return redacted

    return value


class ErrorTracker:
    """Scrubbing error reporter controlled by ERROR_TRACKING_ENABLED & ERROR_TRACKING_DSN."""

    def __init__(self, settings: Settings) -> None:
        self.enabled = settings.ERROR_TRACKING_ENABLED and bool(settings.ERROR_TRACKING_DSN)
        self.dsn = settings.ERROR_TRACKING_DSN
        self.captured_events: list[dict[str, Any]] = []

    def capture_exception(self, exc: Exception, context: dict[str, Any] | None = None) -> dict[str, Any] | None:
        if not self.enabled:
            return None

        event = {
            "error_type": type(exc).__name__,
            "message": scrub_sensitive_data(str(exc)),
            "context": scrub_sensitive_data(context or {}),
        }
        self.captured_events.append(event)
        logger.error("Tracked exception event: %s", event["error_type"])
        return event
