from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.database.mongodb import get_mongo_db
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductLookupResponse
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService

router = APIRouter()


def get_product_service(settings: Settings = Depends(get_settings)) -> ProductService:
    repo = ProductRepository(get_mongo_db())
    off_client = OpenFoodFactsClient(settings=settings)
    return ProductService(repository=repo, off_client=off_client, settings=settings)


@router.get("/products/{barcode}", response_model=ProductLookupResponse)
async def get_product(
    barcode: str,
    service: ProductService = Depends(get_product_service),
) -> ProductLookupResponse:
    return await service.get_product(barcode)
