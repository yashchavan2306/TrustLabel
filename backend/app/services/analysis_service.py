"""Application service coordinating product lookup, intelligence analysis, personalization, and history."""

import logging

from sqlalchemy.exc import SQLAlchemyError

from app.core.security import AuthenticatedClaims
from app.intelligence.intelligence_service import run_product_analysis
from app.intelligence.personalization_service import build_personalization
from app.repositories.assessment_repository import AssessmentRepository
from app.repositories.user_repository import UserRepository
from app.schemas.analysis import ProductAnalysisResponse
from app.schemas.scanner import ScanResponse
from app.services.product_service import ProductService

logger = logging.getLogger(__name__)


class AnalysisService:
    """Runs deterministic analysis, optional personalization, and records authenticated scan history."""

    def __init__(
        self,
        product_service: ProductService,
        assessment_repository: AssessmentRepository,
        user_repository: UserRepository | None = None,
    ) -> None:
        self._product_service = product_service
        self._assessment_repo = assessment_repository
        self._user_repo = user_repository

    async def _attach_personalization_and_history(
        self,
        analysis: ProductAnalysisResponse,
        barcode: str,
        product_name: str | None,
        claims: AuthenticatedClaims | None,
        record_history: bool,
    ) -> ProductAnalysisResponse:
        if claims is None or self._user_repo is None:
            return analysis

        try:
            user, _ = await self._user_repo.get_or_create_user(
                auth_user_id=claims.auth_user_id,
                email=claims.email,
            )
            if record_history:
                await self._user_repo.record_scan_history(
                    user_id=user.id,
                    barcode=barcode,
                    product_name_snapshot=product_name,
                )
            allergies = await self._user_repo.list_allergies(user.id)
        except (SQLAlchemyError, OSError) as exc:
            logger.warning(
                "User repository unavailable during analysis personalization: %s",
                type(exc).__name__,
            )
            return analysis

        personalization = build_personalization(allergies, analysis.allergens.findings)
        return analysis.model_copy(update={"personalization": personalization})

    async def get_product_analysis(
        self,
        barcode: str,
        claims: AuthenticatedClaims | None = None,
    ) -> ProductAnalysisResponse:
        product_resp = await self._product_service.get_product(barcode)
        general_analysis = run_product_analysis(product_resp.product)
        await self._assessment_repo.save_assessment(product_resp.product.barcode, general_analysis)
        return await self._attach_personalization_and_history(
            analysis=general_analysis,
            barcode=product_resp.product.barcode,
            product_name=product_resp.product.name,
            claims=claims,
            record_history=False,
        )

    async def scan_with_analysis(
        self,
        barcode: str,
        claims: AuthenticatedClaims | None = None,
    ) -> ScanResponse:
        product_resp = await self._product_service.get_product(barcode)
        general_analysis = run_product_analysis(product_resp.product)
        await self._assessment_repo.save_assessment(product_resp.product.barcode, general_analysis)
        final_analysis = await self._attach_personalization_and_history(
            analysis=general_analysis,
            barcode=product_resp.product.barcode,
            product_name=product_resp.product.name,
            claims=claims,
            record_history=True,
        )
        return ScanResponse(
            **product_resp.model_dump(),
            analysis=final_analysis,
        )
