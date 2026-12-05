from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedClaims, get_optional_claims
from app.database.mongodb import get_mongo_db
from app.database.postgres import get_session_factory
from app.repositories.assessment_repository import AssessmentRepository
from app.repositories.product_repository import ProductRepository
from app.repositories.user_repository import UserRepository
from app.schemas.analysis import ProductAnalysisResponse
from app.schemas.product import ProductLookupResponse
from app.services.analysis_service import AnalysisService
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService

router = APIRouter()


def get_product_service(settings: Settings = Depends(get_settings)) -> ProductService:
    repo = ProductRepository(get_mongo_db())
    off_client = OpenFoodFactsClient(settings=settings)
    return ProductService(repository=repo, off_client=off_client, settings=settings)


async def get_optional_user_repository() -> AsyncGenerator[UserRepository | None, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        yield None
        return
    async with session_factory() as session:
        yield UserRepository(session=session)


def get_analysis_service(
    product_service: ProductService = Depends(get_product_service),
    user_repo: UserRepository | None = Depends(get_optional_user_repository),
) -> AnalysisService:
    assessment_repo = AssessmentRepository(get_session_factory())
    return AnalysisService(
        product_service=product_service,
        assessment_repository=assessment_repo,
        user_repository=user_repo,
    )


@router.get("/products/{barcode}", response_model=ProductLookupResponse)
async def get_product(
    barcode: str,
    service: ProductService = Depends(get_product_service),
) -> ProductLookupResponse:
    return await service.get_product(barcode)


@router.get("/products/{barcode}/analysis", response_model=ProductAnalysisResponse)
async def get_product_analysis(
    barcode: str,
    claims: AuthenticatedClaims | None = Depends(get_optional_claims),
    service: AnalysisService = Depends(get_analysis_service),
) -> ProductAnalysisResponse:
    return await service.get_product_analysis(barcode, claims=claims)
