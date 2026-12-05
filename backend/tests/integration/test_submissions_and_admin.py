import uuid
from datetime import datetime, timezone

import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.submissions import (
    get_admin_user,
    get_ocr_provider,
    get_storage_backend,
    get_submission_repository,
    get_submission_service,
)
from app.api.v1.endpoints.users import get_user_repository
from app.core.config import Settings
from app.core.security import AuthenticatedClaims, get_jwt_verifier
from app.main import app
from app.models.submission import (
    ProductSubmission,
    SubmissionImage,
    VerificationRecord,
)
from app.models.user import User
from app.schemas.product import (
    InternalDataQuality,
    NormalizedProductDocument,
    ProductDetail,
    ProductProvenance,
)
from app.services.ocr_service import OCRRawResult, parse_ocr_text_fields
from app.services.submission_service import SubmissionService
from tests.integration.test_products_endpoint import InMemoryProductRepository
from tests.integration.test_users_endpoints import InMemoryUserRepository
from tests.unit.test_storage_and_ocr import VALID_JPEG, VALID_PNG


class InMemoryStorageBackend:
    def __init__(self) -> None:
        self.objects: dict[str, tuple[bytes, str]] = {}

    async def upload(self, storage_path: str, data: bytes, content_type: str) -> None:
        self.objects[storage_path] = (data, content_type)

    async def download(self, storage_path: str) -> bytes:
        return self.objects[storage_path][0]


class FakeOCRProvider:
    async def extract_text(self, image_bytes: bytes, content_type: str) -> OCRRawResult:
        raw = "INGREDIENTS: Whole wheat flour, salt."
        parsed, field_conf = parse_ocr_text_fields(raw)
        return OCRRawResult(
            extracted_text=raw,
            confidence=0.89,
            field_confidences=field_conf,
            parsed_fields=parsed,
        )


class InMemorySubmissionRepository:
    def __init__(self) -> None:
        self.submissions: dict[uuid.UUID, ProductSubmission] = {}
        self.images: dict[uuid.UUID, SubmissionImage] = {}
        self.verifications: list[VerificationRecord] = []

    async def create_submission(self, submitted_by, barcode, product_name, brand, notes):
        sub = ProductSubmission(
            id=uuid.uuid4(),
            submitted_by=submitted_by,
            barcode=barcode,
            product_name=product_name,
            brand=brand,
            notes=notes,
            submission_status="pending_review",
            submitted_at=datetime.now(timezone.utc),
        )
        sub.images = []
        self.submissions[sub.id] = sub
        return sub

    async def get_submission(self, submission_id: uuid.UUID):
        return self.submissions.get(submission_id)

    async def list_user_submissions(self, user_id: uuid.UUID, page: int = 1, page_size: int = 20):
        rows = [s for s in self.submissions.values() if s.submitted_by == user_id]
        rows.sort(key=lambda s: s.submitted_at, reverse=True)
        start = (page - 1) * page_size
        return rows[start : start + page_size], len(rows)

    async def add_submission_image(self, submission_id, storage_path, image_type, content_type, size_bytes):
        img = SubmissionImage(
            id=uuid.uuid4(),
            submission_id=submission_id,
            storage_path=storage_path,
            image_type=image_type,
            content_type=content_type,
            size_bytes=size_bytes,
            created_at=datetime.now(timezone.utc),
        )
        self.images[img.id] = img
        self.submissions[submission_id].images.append(img)
        return img

    async def get_submission_image(self, submission_id: uuid.UUID, image_id: uuid.UUID):
        img = self.images.get(image_id)
        if img and img.submission_id == submission_id:
            return img
        return None

    async def save_ocr_audit(self, submission: ProductSubmission, ocr_payload: dict):
        submission.extracted_ocr_json = ocr_payload

    async def list_submissions_for_admin(self, status_filter=None, page: int = 1, page_size: int = 20):
        rows = list(self.submissions.values())
        if status_filter:
            rows = [s for s in rows if s.submission_status == status_filter]
        rows.sort(key=lambda s: s.submitted_at, reverse=True)
        start = (page - 1) * page_size
        return rows[start : start + page_size], len(rows)

    async def record_admin_decision(self, submission, reviewer_id, decision, notes):
        submission.submission_status = decision
        submission.reviewed_by = reviewer_id
        submission.reviewed_at = datetime.now(timezone.utc)
        rec = VerificationRecord(
            id=uuid.uuid4(),
            submission_id=submission.id,
            reviewer_id=reviewer_id,
            decision=decision,
            notes=notes,
            created_at=datetime.now(timezone.utc),
        )
        self.verifications.append(rec)
        return rec


class RoleAwareFakeVerifier:
    async def verify_token(self, token: str) -> AuthenticatedClaims:
        if token == "token-user-a":
            return AuthenticatedClaims(auth_user_id="supa-user-a", email="a@example.com", is_admin=False)
        if token == "token-user-b":
            return AuthenticatedClaims(auth_user_id="supa-user-b", email="b@example.com", is_admin=False)
        if token == "token-admin":
            return AuthenticatedClaims(auth_user_id="supa-admin", email="admin@example.com", is_admin=True)
        raise Exception("unused")


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()


def _wire_submissions(
    max_bytes: int = 5 * 1024 * 1024,
    existing_off_barcode: str | None = None,
):
    user_repo = InMemoryUserRepository()
    sub_repo = InMemorySubmissionRepository()
    storage = InMemoryStorageBackend()
    ocr = FakeOCRProvider()
    product_repo = InMemoryProductRepository()

    if existing_off_barcode:
        product_repo.products[existing_off_barcode] = NormalizedProductDocument(
            id=existing_off_barcode,
            product=ProductDetail(barcode=existing_off_barcode, name="Trusted OFF Product"),
            source=ProductProvenance(
                name="open_food_facts",
                product_code=existing_off_barcode,
                fetched_at=datetime.now(timezone.utc),
                verification_status="source_record",
            ),
            data_quality=InternalDataQuality(status="complete", missing_fields=[]),
        )

    cfg = Settings(MAX_UPLOAD_IMAGE_BYTES=max_bytes)

    def _service():
        return SubmissionService(
            submission_repo=sub_repo,  # type: ignore[arg-type]
            storage=storage,
            ocr_provider=ocr,
            settings=cfg,
            product_repo=product_repo,
        )

    async def _admin_user():
        u, _ = await user_repo.get_or_create_user("supa-admin", "admin@example.com")
        return u

    app.dependency_overrides[get_jwt_verifier] = lambda: RoleAwareFakeVerifier()
    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_submission_repository] = lambda: sub_repo
    app.dependency_overrides[get_storage_backend] = lambda: storage
    app.dependency_overrides[get_ocr_provider] = lambda: ocr
    app.dependency_overrides[get_submission_service] = _service
    # Note: keep require_admin_claims active via RoleAwareFakeVerifier, override only DB lookup for admin user
    from app.core.security import require_admin_claims
    from fastapi import Depends

    async def _verified_admin(claims: AuthenticatedClaims = Depends(require_admin_claims)) -> User:
        u, _ = await user_repo.get_or_create_user(claims.auth_user_id, claims.email)
        return u

    app.dependency_overrides[get_admin_user] = _verified_admin

    return sub_repo, storage, product_repo


@pytest.mark.asyncio
async def test_submission_upload_restrictions_and_non_owner_denied(async_client: AsyncClient):
    sub_repo, storage, product_repo = _wire_submissions(max_bytes=500)
    headers_a = {"Authorization": "Bearer token-user-a"}
    headers_b = {"Authorization": "Bearer token-user-b"}

    # Create submission -> pending_review & unverified, never writes to MongoDB products
    create_res = await async_client.post(
        "/api/v1/submissions",
        json={"barcode": "8901491101837", "product_name": "Local Chips", "brand": "Local"},
        headers=headers_a,
    )
    assert create_res.status_code == 201
    sub_id = create_res.json()["id"]
    assert create_res.json()["status"] == "pending_review"
    assert create_res.json()["verification_status"] == "unverified"
    assert "8901491101837" not in product_repo.products

    # Spoofed image upload rejected
    bad_upload = await async_client.post(
        f"/api/v1/submissions/{sub_id}/images",
        files={"file": ("evil.jpg", b"<html>not-a-jpeg</html>", "image/jpeg")},
        data={"image_type": "front"},
        headers=headers_a,
    )
    assert bad_upload.status_code == 422

    # Oversized upload rejected
    big_upload = await async_client.post(
        f"/api/v1/submissions/{sub_id}/images",
        files={"file": ("big.jpg", VALID_JPEG + b"x" * 600, "image/jpeg")},
        data={"image_type": "front"},
        headers=headers_a,
    )
    assert big_upload.status_code == 422

    # Non-owner upload denied with 403
    non_owner = await async_client.post(
        f"/api/v1/submissions/{sub_id}/images",
        files={"file": ("front.png", VALID_PNG, "image/png")},
        data={"image_type": "front"},
        headers=headers_b,
    )
    assert non_owner.status_code == 403
    assert non_owner.json()["error"]["code"] == "forbidden"

    # Owner upload succeeds with randomized storage path and runs OCR safely
    ok_upload = await async_client.post(
        f"/api/v1/submissions/{sub_id}/images",
        files={"file": ("my-secret-name.png", VALID_PNG, "image/png")},
        data={"image_type": "ingredients"},
        headers=headers_a,
    )
    assert ok_upload.status_code == 201
    img_data = ok_upload.json()
    assert "my-secret-name" not in img_data["storage_path"]
    assert img_data["storage_path"] in storage.objects

    # Non-owner OCR denied
    ocr_b = await async_client.post(
        f"/api/v1/submissions/{sub_id}/ocr",
        json={"image_id": img_data["id"]},
        headers=headers_b,
    )
    assert ocr_b.status_code == 403

    # Owner OCR returns draft text + field confidences and preserves audit payload
    ocr_a = await async_client.post(
        f"/api/v1/submissions/{sub_id}/ocr",
        json={"image_id": img_data["id"]},
        headers=headers_a,
    )
    assert ocr_a.status_code == 200
    assert ocr_a.json()["is_suggestion"] is True
    assert ocr_a.json()["field_confidences"]["ingredients_text"] == 0.75
    assert sub_repo.submissions[uuid.UUID(sub_id)].extracted_ocr_json is not None


@pytest.mark.asyncio
async def test_admin_review_enforces_role_writes_audit_and_never_overwrites_off(
    async_client: AsyncClient,
):
    off_barcode = "3017620422003"
    sub_repo, _, product_repo = _wire_submissions(existing_off_barcode=off_barcode)
    headers_user = {"Authorization": "Bearer token-user-a"}
    headers_admin = {"Authorization": "Bearer token-admin"}

    # Non-admin denied on admin endpoints
    non_admin_list = await async_client.get("/api/v1/admin/submissions", headers=headers_user)
    assert non_admin_list.status_code == 403
    assert non_admin_list.json()["error"]["code"] == "forbidden"

    # Create two submissions: one for an existing OFF barcode, one for a missing barcode
    s1 = (
        await async_client.post(
            "/api/v1/submissions",
            json={"barcode": off_barcode, "product_name": "User Edit To Nutella"},
            headers=headers_user,
        )
    ).json()["id"]
    s2 = (
        await async_client.post(
            "/api/v1/submissions",
            json={"barcode": "8901491101837", "product_name": "New Local Snack", "brand": "Local"},
            headers=headers_user,
        )
    ).json()["id"]

    # Admin lists pending submissions
    admin_list = await async_client.get("/api/v1/admin/submissions?status=pending_review", headers=headers_admin)
    assert admin_list.status_code == 200
    assert admin_list.json()["total"] == 2

    # Admin requests correction on s2 first -> writes VerificationRecord #1
    corr = await async_client.post(
        f"/api/v1/admin/submissions/{s2}/decision",
        json={"decision": "correction_requested", "notes": "Nutrition photo is blurry."},
        headers=headers_admin,
    )
    assert corr.status_code == 200
    assert corr.json()["status"] == "correction_requested"

    # Admin approves s1 (existing OFF barcode) -> writes VerificationRecord #2, NEVER overwrites OFF record!
    app_off = await async_client.post(
        f"/api/v1/admin/submissions/{s1}/decision",
        json={"decision": "approved", "notes": "Verified photo"},
        headers=headers_admin,
    )
    assert app_off.status_code == 200
    assert product_repo.products[off_barcode].source.name == "open_food_facts"
    assert product_repo.products[off_barcode].product.name == "Trusted OFF Product"

    # Admin approves s2 (missing barcode) -> writes VerificationRecord #3 & stores with user_submission provenance
    app_new = await async_client.post(
        f"/api/v1/admin/submissions/{s2}/decision",
        json={"decision": "approved", "notes": "Resubmitted clear label"},
        headers=headers_admin,
    )
    assert app_new.status_code == 200
    new_doc = product_repo.products["8901491101837"]
    assert new_doc.source.name == "user_submission"
    assert new_doc.source.verification_status == "verified_submission"
    assert new_doc.source.reviewer_id is not None
    assert new_doc.source.submission_id == s2

    # All 3 admin decisions recorded in verification_records
    assert len(sub_repo.verifications) == 3
    assert [v.decision for v in sub_repo.verifications] == [
        "correction_requested",
        "approved",
        "approved",
    ]
