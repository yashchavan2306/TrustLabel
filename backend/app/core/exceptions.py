import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import get_settings
from app.core.error_tracking import ErrorTracker

logger = logging.getLogger(__name__)


class AppException(Exception):
    """Base application exception conforming to the API contract error format."""

    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: Any = None,
    ):
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details
        super().__init__(message)


def build_error_response(code: str, message: str, details: Any = None, status_code: int = 400) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "error": {
                "code": code,
                "message": message,
                "details": details,
            }
        },
    )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
        logger.warning(f"AppException: code={exc.code} message={exc.message} path={request.url.path}")
        return build_error_response(
            code=exc.code,
            message=exc.message,
            details=exc.details,
            status_code=exc.status_code,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        logger.warning(f"HTTPException: status_code={exc.status_code} detail={exc.detail} path={request.url.path}")

        # Map HTTP status codes to contract error codes
        code_mapping = {
            status.HTTP_401_UNAUTHORIZED: "unauthorized",
            status.HTTP_403_FORBIDDEN: "forbidden",
            status.HTTP_404_NOT_FOUND: "product_not_found" if "product" in request.url.path else "not_found",
            422: "validation_error",
            status.HTTP_429_TOO_MANY_REQUESTS: "rate_limited",
            status.HTTP_502_BAD_GATEWAY: "source_unavailable",
        }
        code = code_mapping.get(exc.status_code, "http_error")
        message = str(exc.detail) if exc.detail else "An HTTP error occurred."

        return build_error_response(
            code=code,
            message=message,
            details=None,
            status_code=exc.status_code,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        logger.warning(f"ValidationError: errors={exc.errors()} path={request.url.path}")

        # Check if validation error is barcode-specific
        is_barcode_error = any("barcode" in str(err.get("loc", [])) for err in exc.errors())
        code = "invalid_barcode" if is_barcode_error else "validation_error"

        # Provide a human-readable summary
        messages = [f"{'.'.join(str(loc) for loc in err['loc'])}: {err['msg']}" for err in exc.errors()]
        message = "; ".join(messages) if messages else "Invalid request payload."

        return build_error_response(
            code=code,
            message=message,
            details=exc.errors(),
            status_code=422,
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error(f"Unhandled exception at {request.url.path}: {type(exc).__name__}")
        tracker = ErrorTracker(get_settings())
        tracker.capture_exception(
            exc,
            context={
                "path": request.url.path,
                "method": request.method,
                "headers": dict(request.headers),
            },
        )
        return build_error_response(
            code="server_error",
            message="An internal server error occurred.",
            details=None,
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
