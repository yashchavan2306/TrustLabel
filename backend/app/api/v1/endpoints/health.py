from fastapi import APIRouter
from app.core.config import get_settings
from app.schemas.health import DatabasesHealth, HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        app_env=settings.APP_ENV,
        version=settings.VERSION,
        databases=DatabasesHealth(
            mongodb="unavailable",
            postgres="unavailable",
        ),
    )
