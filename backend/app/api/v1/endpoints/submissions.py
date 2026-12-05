import uuid

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.endpoints.users import get_current_user_and_profile
from app.core.config import Settings, get_settings
from app.core.rate_limit import rate_limit
from app.core.security import AuthenticatedClaims, require_admin_claims
from app.database.mongodb import get_mongo_db
from app.database.postgres import get_db_session
from app.models.user import User, UserProfile
from app.repositories.product_repository import ProductRepository
from app.repositories.submission_repository import SubmissionRepository
from app.repositories.user_repository import UserRepository
from app.schemas.submission import (
    AdminDecisionRequest,
    AdminDecisionResponse,
    AdminSubmissionListResponse,
    CreateSubmissionRequest,
    RunOCRRequest,
    SubmissionImageResponse,
    SubmissionImageType,
    SubmissionListResponse,
    SubmissionOCRResponse,
    SubmissionResponse,
    SubmissionStatus,
)
from app.services.ocr_service import DefaultStubOCRProvider, OCRProvider
from app.services.storage_service import ObjectStorageBackend, SupabaseStorageBackend
from app.services.submission_service import SubmissionService

router = APIRouter(tags=["submissions"])


def get_storage_backend(settings: Settings = Depends(get_settings)) -> ObjectStorageBackend:
    return SupabaseStorageBackend(settings=settings)


def get_ocr_provider() -> OCRProvider:
    return DefaultStubOCRProvider()


def get_submission_repository(
    session: AsyncSession = Depends(get_db_session),
) -> SubmissionRepository:
    return SubmissionRepository(session=session)


def get_submission_service(
    repo: SubmissionRepository = Depends(get_submission_repository),
    storage: ObjectStorageBackend = Depends(get_storage_backend),
    ocr_provider: OCRProvider = Depends(get_ocr_provider),
    settings: Settings = Depends(get_settings),
) -> SubmissionService:
    return SubmissionService(
        submission_repo=repo,
        storage=storage,
        ocr_provider=ocr_provider,
        settings=settings,
        product_repo=ProductRepository(get_mongo_db()),
    )


async def get_admin_user(
    claims: AuthenticatedClaims = Depends(require_admin_claims),
    session: AsyncSession = Depends(get_db_session),
) -> User:
    user, _ = await UserRepository(session=session).get_or_create_user(
        auth_user_id=claims.auth_user_id,
        email=claims.email,
    )
    return user


@router.post(
    "/submissions",
    response_model=SubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_submission(
    payload: CreateSubmissionRequest,
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionResponse:
    user, _ = current
    return await service.create_submission(user.id, payload)


@router.get("/submissions/me", response_model=SubmissionListResponse)
async def list_my_submissions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionListResponse:
    user, _ = current
    return await service.list_my_submissions(user.id, page=page, page_size=page_size)


@router.post(
    "/submissions/{submission_id}/images",
    response_model=SubmissionImageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_submission_image(
    submission_id: uuid.UUID,
    file: UploadFile = File(...),
    image_type: SubmissionImageType = Form(...),
    _rl: None = Depends(rate_limit("upload", lambda s: s.RATE_LIMIT_UPLOAD_PER_MIN)),
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionImageResponse:
    user, _ = current
    file_bytes = await file.read()
    return await service.upload_submission_image(
        user_id=user.id,
        submission_id=submission_id,
        image_type=image_type,
        file_bytes=file_bytes,
        content_type=file.content_type,
    )


@router.post("/submissions/{submission_id}/ocr", response_model=SubmissionOCRResponse)
async def run_submission_ocr(
    submission_id: uuid.UUID,
    payload: RunOCRRequest,
    _rl: None = Depends(rate_limit("ocr", lambda s: s.RATE_LIMIT_OCR_PER_MIN)),
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionOCRResponse:
    user, _ = current
    return await service.run_ocr(
        user_id=user.id,
        submission_id=submission_id,
        image_id=payload.image_id,
    )


@router.get("/admin/submissions", response_model=AdminSubmissionListResponse)
async def list_admin_submissions(
    status_filter: SubmissionStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(get_admin_user),
    service: SubmissionService = Depends(get_submission_service),
) -> AdminSubmissionListResponse:
    return await service.list_admin_submissions(
        status_filter=status_filter,
        page=page,
        page_size=page_size,
    )


@router.post("/admin/submissions/{submission_id}/decision", response_model=AdminDecisionResponse)
async def decide_admin_submission(
    submission_id: uuid.UUID,
    payload: AdminDecisionRequest,
    admin_user: User = Depends(get_admin_user),
    service: SubmissionService = Depends(get_submission_service),
) -> AdminDecisionResponse:
    return await service.decide_submission(
        reviewer_id=admin_user.id,
        submission_id=submission_id,
        payload=payload,
    )
