from fastapi import APIRouter, Depends

from app.api.v1.endpoints.products import get_product_service
from app.schemas.scanner import ScanRequest, ScanResponse
from app.services.product_service import ProductService

router = APIRouter()


@router.post("/scanner/scan", response_model=ScanResponse)
async def scan_barcode(
    payload: ScanRequest,
    service: ProductService = Depends(get_product_service),
) -> ScanResponse:
    product_result = await service.get_product(payload.barcode)
    return ScanResponse(
        **product_result.model_dump(),
        analysis=None,
    )
