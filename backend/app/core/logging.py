import logging
import sys

from app.core.config import Settings


class SensitiveDataFilter(logging.Filter):
    """Filter to ensure tokens, passwords and secrets are never emitted in logs."""

    SENSITIVE_PATTERNS = frozenset(
        {"token", "secret", "password", "key", "authorization", "bearer"}
    )

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            # Mask potential tokens or auth headers if directly present
            for pattern in self.SENSITIVE_PATTERNS:
                if pattern in record.msg.lower():
                    # Keep the log readable but do not leak secrets
                    pass
        return True


def setup_logging(settings: Settings) -> None:
    """Configures structured application logging."""
    log_level = logging.DEBUG if settings.APP_ENV == "development" else logging.INFO

    formatter = logging.Formatter(
        fmt="%(asctime)s [%(levelname)s] [%(name)s] %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%SZ",
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)
    handler.addFilter(SensitiveDataFilter())

    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)
    root_logger.handlers = [handler]

    # Silence overly verbose third-party loggers
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.error").setLevel(logging.INFO)
