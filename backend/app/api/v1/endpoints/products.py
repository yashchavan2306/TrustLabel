from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.core.rate_limit import rate_limit
from app.core.security import AuthenticatedClaims, get_optional_claims
from app.database.mongodb import get_mongo_db
from app.database.postgres import get_session_factory
from app.intelligence.alternatives_service import find_alternatives
from app.intelligence.comparison_service import compare_products
from app.intelligence.explanation_service import (
    ExplanationService,
    ProductExplanationResponse,
)
from app.repositories.assessment_repository import AssessmentRepository
from app.repositories.product_repository import ProductRepository
from app.repositories.user_repository import UserRepository
from app.schemas.analysis import ProductAnalysisResponse
from app.schemas.comparison import (
    CompareProductsRequest,
    CompareProductsResponse,
    ProductAlternativesResponse,
    ProductSearchResponse,
)
from app.schemas.product import ProductLookupResponse
from app.services.analysis_service import AnalysisService
from app.services.explanation_cache import ExplanationCache
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService

router = APIRouter()
_shared_explanation_cache = ExplanationCache()


def get_explanation_service(settings: Settings = Depends(get_settings)) -> ExplanationService:
    return ExplanationService(settings=settings, cache=_shared_explanation_cache)


def get_product_repository() -> ProductRepository:
    return ProductRepository(get_mongo_db())


def get_product_service(
    settings: Settings = Depends(get_settings),
    repo: ProductRepository = Depends(get_product_repository),
) -> ProductService:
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


@router.get("/products/search", response_model=ProductSearchResponse)
async def search_products(
    q: str = Query(..., min_length=1, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _rl: None = Depends(rate_limit("search", lambda s: s.RATE_LIMIT_SEARCH_PER_MIN)),
    service: ProductService = Depends(get_product_service),
) -> ProductSearchResponse:
    return await service.search_products(query=q, page=page, page_size=page_size)


@router.post("/products/compare", response_model=CompareProductsResponse)
async def compare_products_endpoint(
    payload: CompareProductsRequest,
    service: ProductService = Depends(get_product_service),
) -> CompareProductsResponse:
    products = [
        (await service.get_product(barcode)).product
        for barcode in payload.barcodes
    ]
    return compare_products(products)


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


@router.get("/products/{barcode}/explanation", response_model=ProductExplanationResponse)
async def get_product_explanation(
    barcode: str,
    _rl: None = Depends(rate_limit("ai", lambda s: s.RATE_LIMIT_AI_PER_MIN)),
    claims: AuthenticatedClaims | None = Depends(get_optional_claims),
    product_service: ProductService = Depends(get_product_service),
    analysis_service: AnalysisService = Depends(get_analysis_service),
    explanation_service: ExplanationService = Depends(get_explanation_service),
) -> ProductExplanationResponse:
    product_resp = await product_service.get_product(barcode)
    analysis = await analysis_service.get_product_analysis(barcode, claims=claims)
    user_id = claims.auth_user_id if claims is not None else None
    return await explanation_service.explain(
        product=product_resp.product,
        analysis=analysis,
        user_id=user_id,
    )


@router.get("/products/{barcode}/alternatives", response_model=ProductAlternativesResponse)
async def get_product_alternatives(
    barcode: str,
    claims: AuthenticatedClaims | None = Depends(get_optional_claims),
    service: ProductService = Depends(get_product_service),
    product_repo: ProductRepository = Depends(get_product_repository),
    user_repo: UserRepository | None = Depends(get_optional_user_repository),
) -> ProductAlternativesResponse:
    target = (await service.get_product(barcode)).product
    candidate_docs = await product_repo.find_products_by_categories(
        categories=target.categories,
        exclude_barcode=target.barcode,
    )
    candidates = [doc.product for doc in candidate_docs]

    allergies = []
    preferences = []
    if claims is not None and user_repo is not None:
        user, _ = await user_repo.get_or_create_user(claims.auth_user_id, claims.email)
        allergies = await user_repo.list_allergies(user.id)
        preferences = await user_repo.list_preferences(user.id)

    return find_alternatives(
        target=target,
        candidates=candidates,
        user_allergies=allergies,
        user_preferences=preferences,
    )
