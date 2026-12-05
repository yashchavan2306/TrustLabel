"""Service coordinating missing-product submissions, image uploads, OCR drafts, and admin verification."""

import uuid
from datetime import datetime, timezone
from typing import Any

from app.core.config import Settings
from app.core.exceptions import AppException
from app.models.submission import ProductSubmission
from app.repositories.product_repository import ProductRepository
from app.repositories.submission_repository import SubmissionRepository
from app.schemas.product import (
    InternalDataQuality,
    NormalizedProductDocument,
    ProductDetail,
    ProductProvenance,
)
from app.schemas.submission import (
    AdminDecisionRequest,
    AdminDecisionResponse,
    AdminSubmissionItem,
    AdminSubmissionListResponse,
    CreateSubmissionRequest,
    SubmissionImageResponse,
    SubmissionImageSummary,
    SubmissionImageType,
    SubmissionListResponse,
    SubmissionOCRResponse,
    SubmissionResponse,
)
from app.services.barcode import validate_barcode
from app.services.normalization_service import SCHEMA_VERSION
from app.services.ocr_service import OCRProvider
from app.services.storage_service import (
    ObjectStorageBackend,
    build_randomized_storage_path,
    validate_and_inspect_image,
)


def _to_submission_response(sub: ProductSubmission) -> SubmissionResponse:
    return SubmissionResponse(
        id=sub.id,
        barcode=sub.barcode,
        product_name=sub.product_name,
        brand=sub.brand,
        status=sub.submission_status,  # type: ignore[arg-type]
        verification_status="verified" if sub.submission_status == "approved" else "unverified",
        submitted_at=sub.submitted_at,
        reviewed_at=sub.reviewed_at,
        images=[
            SubmissionImageSummary(
                id=img.id,
                image_type=img.image_type,  # type: ignore[arg-type]
                storage_path=img.storage_path,
            )
            for img in sub.images
        ],
    )


class SubmissionService:
    """Orchestrates user submissions, secure image storage, OCR suggestions, and admin approval."""

    def __init__(
        self,
        submission_repo: SubmissionRepository,
        storage: ObjectStorageBackend,
        ocr_provider: OCRProvider,
        settings: Settings,
        product_repo: ProductRepository | None = None,
    ) -> None:
        self._repo = submission_repo
        self._storage = storage
        self._ocr = ocr_provider
        self._settings = settings
        self._product_repo = product_repo

    async def create_submission(
        self,
        user_id: uuid.UUID,
        payload: CreateSubmissionRequest,
    ) -> SubmissionResponse:
        barcode = validate_barcode(payload.barcode)
        sub = await self._repo.create_submission(
            submitted_by=user_id,
            barcode=barcode,
            product_name=payload.product_name.strip() if payload.product_name else None,
            brand=payload.brand.strip() if payload.brand else None,
            notes=payload.notes.strip() if payload.notes else None,
        )
        return _to_submission_response(sub)

    async def list_my_submissions(
        self,
        user_id: uuid.UUID,
        page: int = 1,
        page_size: int = 20,
    ) -> SubmissionListResponse:
        subs, total = await self._repo.list_user_submissions(user_id, page=page, page_size=page_size)
        return SubmissionListResponse(
            items=[_to_submission_response(s) for s in subs],
            page=page,
            page_size=page_size,
            total=total,
        )

    async def upload_submission_image(
        self,
        user_id: uuid.UUID,
        submission_id: uuid.UUID,
        image_type: SubmissionImageType,
        file_bytes: bytes,
        content_type: str | None,
    ) -> SubmissionImageResponse:
        sub = await self._get_owned_submission(user_id, submission_id)
        canonical_ct, ext = validate_and_inspect_image(
            data=file_bytes,
            claimed_content_type=content_type,
            max_bytes=self._settings.MAX_UPLOAD_IMAGE_BYTES,
        )
        storage_path = build_randomized_storage_path(sub.id, ext)
        await self._storage.upload(storage_path, file_bytes, canonical_ct)

        img = await self._repo.add_submission_image(
            submission_id=sub.id,
            storage_path=storage_path,
            image_type=image_type,
            content_type=canonical_ct,
            size_bytes=len(file_bytes),
        )
        return SubmissionImageResponse(
            id=img.id,
            submission_id=img.submission_id,
            storage_path=img.storage_path,
            image_type=img.image_type,  # type: ignore[arg-type]
            created_at=img.created_at,
        )

    async def run_ocr(
        self,
        user_id: uuid.UUID,
        submission_id: uuid.UUID,
        image_id: uuid.UUID,
    ) -> SubmissionOCRResponse:
        sub = await self._get_owned_submission(user_id, submission_id)
        img = await self._repo.get_submission_image(sub.id, image_id)
        if img is None:
            raise AppException(
                code="not_found",
                message="Submission image was not found.",
                status_code=404,
            )

        image_bytes = await self._storage.download(img.storage_path)
        ocr_result = await self._ocr.extract_text(image_bytes, img.content_type)

        audit_payload = {
            "image_id": str(img.id),
            "storage_path": img.storage_path,
            "extracted_text": ocr_result.extracted_text,
            "confidence": ocr_result.confidence,
            "field_confidences": ocr_result.field_confidences,
            "parsed_fields": ocr_result.parsed_fields,
            "ran_at": datetime.now(timezone.utc).isoformat(),
        }
        await self._repo.save_ocr_audit(sub, audit_payload)

        return SubmissionOCRResponse(
            submission_id=sub.id,
            extracted_text=ocr_result.extracted_text,
            confidence=ocr_result.confidence,
            field_confidences=ocr_result.field_confidences,
            parsed_fields=ocr_result.parsed_fields,
            is_suggestion=True,
        )

    async def list_admin_submissions(
        self,
        status_filter: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> AdminSubmissionListResponse:
        subs, total = await self._repo.list_submissions_for_admin(
            status_filter=status_filter,
            page=page,
            page_size=page_size,
        )
        return AdminSubmissionListResponse(
            items=[
                AdminSubmissionItem(
                    id=s.id,
                    submitted_by=s.submitted_by,
                    barcode=s.barcode,
                    product_name=s.product_name,
                    brand=s.brand,
                    status=s.submission_status,  # type: ignore[arg-type]
                    submitted_at=s.submitted_at,
                    reviewed_by=s.reviewed_by,
                    reviewed_at=s.reviewed_at,
                    images=[
                        SubmissionImageSummary(
                            id=img.id,
                            image_type=img.image_type,  # type: ignore[arg-type]
                            storage_path=img.storage_path,
                        )
                        for img in s.images
                    ],
                )
                for s in subs
            ],
            page=page,
            page_size=page_size,
            total=total,
        )

    async def decide_submission(
        self,
        reviewer_id: uuid.UUID,
        submission_id: uuid.UUID,
        payload: AdminDecisionRequest,
    ) -> AdminDecisionResponse:
        sub = await self._repo.get_submission(submission_id)
        if sub is None:
            raise AppException(
                code="not_found",
                message="Product submission was not found.",
                status_code=404,
            )

        await self._repo.record_admin_decision(
            submission=sub,
            reviewer_id=reviewer_id,
            decision=payload.decision,
            notes=payload.notes,
        )

        # If approved, store normalized product ONLY when no trusted OFF record exists.
        # Never overwrite Open Food Facts records (`products` with source=open_food_facts or `product_sources`).
        if payload.decision == "approved" and self._product_repo is not None:
            existing = await self._product_repo.get_product(sub.barcode)
            if existing is None or existing.source.name != "open_food_facts":
                now = datetime.now(timezone.utc)
                detail = _build_approved_product_detail(sub, payload.normalized_product_data)
                approved_doc = NormalizedProductDocument(
                    id=sub.barcode,
                    product=detail,
                    source=ProductProvenance(
                        name="user_submission",
                        product_code=sub.barcode,
                        fetched_at=now,
                        last_modified=now,
                        verification_status="verified_submission",
                        reviewer_id=str(reviewer_id),
                        submission_id=str(sub.id),
                    ),
                    data_quality=InternalDataQuality(
                        status="partial",
                        missing_fields=[],
                    ),
                    schema_version=SCHEMA_VERSION,
                )
                await self._product_repo.upsert_product(approved_doc)
                await self._product_repo.clear_negative_cache(sub.barcode)

        return AdminDecisionResponse(
            id=sub.id,
            status=sub.submission_status,  # type: ignore[arg-type]
            reviewed_by=reviewer_id,
            reviewed_at=sub.reviewed_at or datetime.now(timezone.utc),
            notes=payload.notes,
        )

    async def _get_owned_submission(
        self,
        user_id: uuid.UUID,
        submission_id: uuid.UUID,
    ) -> ProductSubmission:
        sub = await self._repo.get_submission(submission_id)
        if sub is None:
            raise AppException(
                code="not_found",
                message="Product submission was not found.",
                status_code=404,
            )
        if sub.submitted_by != user_id:
            raise AppException(
                code="forbidden",
                message="You do not have permission to access another user's submission.",
                status_code=403,
            )
        return sub


def _build_approved_product_detail(
    sub: ProductSubmission,
    override_data: dict[str, Any] | None,
) -> ProductDetail:
    data = dict(override_data or {})
    data["barcode"] = sub.barcode
    if not data.get("name"):
        data["name"] = sub.product_name
    if not data.get("brand"):
        data["brand"] = sub.brand
    return ProductDetail.model_validate(data)
