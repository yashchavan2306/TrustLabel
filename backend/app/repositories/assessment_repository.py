"""PostgreSQL repository for persisting derived product assessments separately from products."""

import logging
import uuid

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.assessment import ProductAssessment
from app.schemas.analysis import ProductAnalysisResponse

logger = logging.getLogger(__name__)


class AssessmentRepository:
    """Stores derived intelligence assessments separately in PostgreSQL."""

    def __init__(self, session_factory: async_sessionmaker[AsyncSession] | None) -> None:
        self._session_factory = session_factory

    @staticmethod
    def format_rule_version(analysis: ProductAnalysisResponse) -> str:
        rv = analysis.rule_versions
        return (
            f"nutrition:{rv.nutrition}|ingredients:{rv.ingredients}|"
            f"allergens:{rv.allergens}|processing:{rv.processing}"
        )

    async def save_assessment(
        self,
        barcode: str,
        analysis: ProductAnalysisResponse,
        user_id: uuid.UUID | None = None,
    ) -> ProductAssessment | None:
        if self._session_factory is None:
            return None

        record = ProductAssessment(
            user_id=user_id,
            barcode=barcode,
            assessment_json=analysis.model_dump(mode="json"),
            rule_version=self.format_rule_version(analysis),
        )
        try:
            async with self._session_factory() as session:
                session.add(record)
                await session.commit()
                await session.refresh(record)
            return record
        except (SQLAlchemyError, OSError) as exc:
            logger.warning("Failed to persist product_assessment for %s: %s", barcode, type(exc).__name__)
            return None

    async def get_latest_assessment(
        self,
        barcode: str,
        user_id: uuid.UUID | None = None,
    ) -> ProductAssessment | None:
        if self._session_factory is None:
            return None
        try:
            async with self._session_factory() as session:
                stmt = (
                    select(ProductAssessment)
                    .where(ProductAssessment.barcode == barcode)
                    .where(ProductAssessment.user_id == user_id)
                    .order_by(ProductAssessment.created_at.desc())
                    .limit(1)
                )
                result = await session.execute(stmt)
                return result.scalar_one_or_none()
        except (SQLAlchemyError, OSError) as exc:
            logger.warning("Failed to read product_assessment for %s: %s", barcode, type(exc).__name__)
            return None
