"""Application service coordinating product lookup, intelligence analysis, and assessment storage."""

from app.intelligence.intelligence_service import run_product_analysis
from app.repositories.assessment_repository import AssessmentRepository
from app.schemas.analysis import ProductAnalysisResponse
from app.schemas.scanner import ScanResponse
from app.services.product_service import ProductService


class AnalysisService:
    """Runs deterministic analysis for a product and stores assessments separately."""

    def __init__(
        self,
        product_service: ProductService,
        assessment_repository: AssessmentRepository,
    ) -> None:
        self._product_service = product_service
        self._assessment_repo = assessment_repository

    async def get_product_analysis(self, barcode: str) -> ProductAnalysisResponse:
        product_resp = await self._product_service.get_product(barcode)
        analysis = run_product_analysis(product_resp.product)
        await self._assessment_repo.save_assessment(product_resp.product.barcode, analysis)
        return analysis

    async def scan_with_analysis(self, barcode: str) -> ScanResponse:
        product_resp = await self._product_service.get_product(barcode)
        analysis = run_product_analysis(product_resp.product)
        await self._assessment_repo.save_assessment(product_resp.product.barcode, analysis)
        return ScanResponse(
            **product_resp.model_dump(),
            analysis=analysis,
        )
