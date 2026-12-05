from fastapi import APIRouter, Depends

from app.api.v1.endpoints.products import get_analysis_service
from app.core.rate_limit import rate_limit
from app.core.security import AuthenticatedClaims, get_optional_claims
from app.schemas.scanner import ScanRequest, ScanResponse
from app.services.analysis_service import AnalysisService

router = APIRouter()


@router.post("/scanner/scan", response_model=ScanResponse)
async def scan_barcode(
    payload: ScanRequest,
    _rl: None = Depends(rate_limit("scan", lambda s: s.RATE_LIMIT_SCAN_PER_MIN)),
    claims: AuthenticatedClaims | None = Depends(get_optional_claims),
    service: AnalysisService = Depends(get_analysis_service),
) -> ScanResponse:
    return await service.scan_with_analysis(payload.barcode, claims=claims)
