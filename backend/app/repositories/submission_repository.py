"""PostgreSQL async repository for missing product submissions, images, and verification audit trail."""

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.submission import (
    ProductSubmission,
    SubmissionImage,
    VerificationRecord,
)


class SubmissionRepository:
    """Persistence layer for user product submissions and admin verification records."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_submission(
        self,
        submitted_by: uuid.UUID,
        barcode: str,
        product_name: str | None,
        brand: str | None,
        notes: str | None,
    ) -> ProductSubmission:
        submission = ProductSubmission(
            submitted_by=submitted_by,
            barcode=barcode,
            product_name=product_name,
            brand=brand,
            notes=notes,
            submission_status="pending_review",
        )
        self._session.add(submission)
        await self._session.commit()
        return await self.get_submission(submission.id)  # type: ignore[return-value]

    async def get_submission(self, submission_id: uuid.UUID) -> ProductSubmission | None:
        stmt = (
            select(ProductSubmission)
            .options(selectinload(ProductSubmission.images))
            .where(ProductSubmission.id == submission_id)
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def list_user_submissions(
        self,
        user_id: uuid.UUID,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[ProductSubmission], int]:
        total_stmt = (
            select(func.count())
            .select_from(ProductSubmission)
            .where(ProductSubmission.submitted_by == user_id)
        )
        total = int((await self._session.execute(total_stmt)).scalar_one())

        offset = (page - 1) * page_size
        stmt = (
            select(ProductSubmission)
            .options(selectinload(ProductSubmission.images))
            .where(ProductSubmission.submitted_by == user_id)
            .order_by(ProductSubmission.submitted_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        items = list((await self._session.execute(stmt)).scalars().all())
        return items, total

    async def add_submission_image(
        self,
        submission_id: uuid.UUID,
        storage_path: str,
        image_type: str,
        content_type: str,
        size_bytes: int,
    ) -> SubmissionImage:
        img = SubmissionImage(
            submission_id=submission_id,
            storage_path=storage_path,
            image_type=image_type,
            content_type=content_type,
            size_bytes=size_bytes,
        )
        self._session.add(img)
        await self._session.commit()
        await self._session.refresh(img)
        return img

    async def get_submission_image(
        self,
        submission_id: uuid.UUID,
        image_id: uuid.UUID,
    ) -> SubmissionImage | None:
        stmt = select(SubmissionImage).where(
            SubmissionImage.id == image_id,
            SubmissionImage.submission_id == submission_id,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def save_ocr_audit(
        self,
        submission: ProductSubmission,
        ocr_payload: dict[str, Any],
    ) -> None:
        submission.extracted_ocr_json = ocr_payload
        await self._session.commit()

    async def list_submissions_for_admin(
        self,
        status_filter: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[ProductSubmission], int]:
        count_stmt = select(func.count()).select_from(ProductSubmission)
        list_stmt = select(ProductSubmission).options(selectinload(ProductSubmission.images))

        if status_filter:
            count_stmt = count_stmt.where(ProductSubmission.submission_status == status_filter)
            list_stmt = list_stmt.where(ProductSubmission.submission_status == status_filter)

        total = int((await self._session.execute(count_stmt)).scalar_one())
        offset = (page - 1) * page_size
        list_stmt = (
            list_stmt.order_by(ProductSubmission.submitted_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        items = list((await self._session.execute(list_stmt)).scalars().all())
        return items, total

    async def record_admin_decision(
        self,
        submission: ProductSubmission,
        reviewer_id: uuid.UUID,
        decision: str,
        notes: str | None,
    ) -> VerificationRecord:
        now = datetime.now(timezone.utc)
        submission.submission_status = decision
        submission.reviewed_by = reviewer_id
        submission.reviewed_at = now

        record = VerificationRecord(
            submission_id=submission.id,
            reviewer_id=reviewer_id,
            decision=decision,
            notes=notes,
        )
        self._session.add(record)
        await self._session.commit()
        await self._session.refresh(submission)
        await self._session.refresh(record)
        return record
