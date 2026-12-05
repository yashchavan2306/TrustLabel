import asyncio

from fastapi import APIRouter

from app.core.config import get_settings
from app.database.mongodb import check_mongodb_health
from app.database.postgres import check_postgres_health
from app.schemas.health import DatabasesHealth, HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    settings = get_settings()
    mongodb_status, postgres_status = await asyncio.gather(
        check_mongodb_health(),
        check_postgres_health(),
    )
    return HealthResponse(
        status="ok",
        app_env=settings.APP_ENV,
        version=settings.VERSION,
        databases=DatabasesHealth(
            mongodb=mongodb_status,
            postgres=postgres_status,
        ),
    )
