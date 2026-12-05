import uuid

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import AuthenticatedClaims, get_required_claims
from app.database.mongodb import get_mongo_db
from app.database.postgres import get_db_session
from app.models.user import User, UserProfile
from app.repositories.product_repository import ProductRepository
from app.repositories.user_repository import UserRepository
from app.schemas.user import (
    AddUserAllergyRequest,
    DietaryPreferenceListResponse,
    ScanHistoryListResponse,
    UpdateDietaryPreferencesRequest,
    UpdateUserProfileRequest,
    UserAllergyListResponse,
    UserAllergyResponse,
    UserProfileResponse,
)
from app.services.user_service import UserService

router = APIRouter(prefix="/users/me", tags=["users"])


def get_user_repository(session: AsyncSession = Depends(get_db_session)) -> UserRepository:
    return UserRepository(session=session)


def get_user_service(
    user_repo: UserRepository = Depends(get_user_repository),
) -> UserService:
    product_repo = ProductRepository(get_mongo_db())
    return UserService(user_repo=user_repo, product_repo=product_repo)


async def get_current_user_and_profile(
    claims: AuthenticatedClaims = Depends(get_required_claims),
    user_repo: UserRepository = Depends(get_user_repository),
) -> tuple[User, UserProfile]:
    return await user_repo.get_or_create_user(
        auth_user_id=claims.auth_user_id,
        email=claims.email,
    )


@router.get("", response_model=UserProfileResponse)
async def get_me(
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> UserProfileResponse:
    user, profile = current
    return await service.get_profile(user, profile)


@router.put("", response_model=UserProfileResponse)
async def update_me(
    payload: UpdateUserProfileRequest,
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> UserProfileResponse:
    user, profile = current
    return await service.update_profile(
        user,
        profile,
        display_name=payload.display_name,
        dietary_goal=payload.dietary_goal,
    )


@router.get("/allergies", response_model=UserAllergyListResponse)
async def get_my_allergies(
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> UserAllergyListResponse:
    user, _ = current
    return await service.get_allergies(user.id)


@router.post(
    "/allergies",
    response_model=UserAllergyResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_my_allergy(
    payload: AddUserAllergyRequest,
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> UserAllergyResponse:
    user, _ = current
    return await service.add_allergy(user.id, payload.allergen_id)


@router.delete("/allergies/{allergy_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_allergy(
    allergy_id: uuid.UUID,
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> Response:
    user, _ = current
    await service.remove_allergy(user.id, allergy_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/preferences", response_model=DietaryPreferenceListResponse)
async def get_my_preferences(
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> DietaryPreferenceListResponse:
    user, _ = current
    return await service.get_preferences(user.id)


@router.put("/preferences", response_model=DietaryPreferenceListResponse)
async def update_my_preferences(
    payload: UpdateDietaryPreferencesRequest,
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> DietaryPreferenceListResponse:
    user, _ = current
    return await service.update_preferences(user.id, payload.preferences)


@router.get("/history", response_model=ScanHistoryListResponse)
async def get_my_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current: tuple[User, UserProfile] = Depends(get_current_user_and_profile),
    service: UserService = Depends(get_user_service),
) -> ScanHistoryListResponse:
    user, _ = current
    return await service.get_history(user.id, page=page, page_size=page_size)
