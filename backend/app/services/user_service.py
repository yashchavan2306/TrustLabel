"""User account service coordinating PostgreSQL user data and MongoDB history details."""

import uuid

from app.models.user import User, UserProfile
from app.repositories.product_repository import ProductRepository
from app.repositories.user_repository import UserRepository
from app.schemas.user import (
    DietaryPreferenceInput,
    DietaryPreferenceListResponse,
    ScanHistoryItemResponse,
    ScanHistoryListResponse,
    UserAllergyListResponse,
    UserAllergyResponse,
    UserProfileResponse,
)


class UserService:
    """Coordinates user profile, allergy, preference, and scan history operations."""

    def __init__(
        self,
        user_repo: UserRepository,
        product_repo: ProductRepository | None = None,
    ) -> None:
        self._user_repo = user_repo
        self._product_repo = product_repo

    async def get_profile(self, user: User, profile: UserProfile) -> UserProfileResponse:
        return await self._user_repo.get_profile_response(user, profile)

    async def update_profile(
        self,
        user: User,
        profile: UserProfile,
        display_name: str | None,
        dietary_goal: str | None,
    ) -> UserProfileResponse:
        return await self._user_repo.update_profile(user, profile, display_name, dietary_goal)

    async def get_allergies(self, user_id: uuid.UUID) -> UserAllergyListResponse:
        items = await self._user_repo.list_allergies(user_id)
        return UserAllergyListResponse(items=items)

    async def add_allergy(self, user_id: uuid.UUID, allergen_id: str) -> UserAllergyResponse:
        return await self._user_repo.add_allergy(user_id, allergen_id)

    async def remove_allergy(self, user_id: uuid.UUID, allergy_id: uuid.UUID) -> None:
        await self._user_repo.delete_allergy(user_id, allergy_id)

    async def get_preferences(self, user_id: uuid.UUID) -> DietaryPreferenceListResponse:
        items = await self._user_repo.list_preferences(user_id)
        return DietaryPreferenceListResponse(items=items)

    async def update_preferences(
        self,
        user_id: uuid.UUID,
        preferences: list[DietaryPreferenceInput],
    ) -> DietaryPreferenceListResponse:
        items = await self._user_repo.replace_preferences(user_id, preferences)
        return DietaryPreferenceListResponse(items=items)

    async def get_history(
        self,
        user_id: uuid.UUID,
        page: int = 1,
        page_size: int = 20,
    ) -> ScanHistoryListResponse:
        rows, total = await self._user_repo.list_scan_history(
            user_id=user_id,
            page=page,
            page_size=page_size,
        )

        # Cross-database enrichment from MongoDB (never assuming cross-DB transactions)
        product_cache: dict[str, tuple[str | None, str | None, str | None]] = {}
        items: list[ScanHistoryItemResponse] = []
        for row in rows:
            if row.barcode not in product_cache:
                name, brand, image_url = row.product_name_snapshot, None, None
                if self._product_repo is not None:
                    doc = await self._product_repo.get_product(row.barcode)
                    if doc is not None:
                        name = doc.product.name or name
                        brand = doc.product.brand
                        image_url = doc.product.image_url
                product_cache[row.barcode] = (name, brand, image_url)

            name, brand, image_url = product_cache[row.barcode]
            items.append(
                ScanHistoryItemResponse(
                    id=row.id,
                    barcode=row.barcode,
                    product_name=name,
                    brand=brand,
                    image_url=image_url,
                    scanned_at=row.scanned_at,
                )
            )

        return ScanHistoryListResponse(
            items=items,
            page=page,
            page_size=page_size,
            total=total,
        )
