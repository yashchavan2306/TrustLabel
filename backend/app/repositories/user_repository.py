"""PostgreSQL async repository for users, profiles, allergies, preferences, and scan history."""

import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppException
from app.models.user import (
    AllergenReference,
    DietaryPreference,
    ScanHistory,
    User,
    UserAllergy,
    UserProfile,
)
from app.schemas.user import (
    DietaryPreferenceInput,
    DietaryPreferenceItem,
    UserAllergyResponse,
    UserProfileResponse,
)


class UserRepository:
    """Relational persistence layer for user accounts and declared preferences."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_or_create_user(
        self,
        auth_user_id: str,
        email: str | None = None,
    ) -> tuple[User, UserProfile]:
        stmt = select(User).where(User.auth_user_id == auth_user_id)
        result = await self._session.execute(stmt)
        user = result.scalar_one_or_none()

        if user is None:
            user = User(auth_user_id=auth_user_id, email=email)
            self._session.add(user)
            try:
                await self._session.flush()
                profile = UserProfile(user_id=user.id)
                self._session.add(profile)
                await self._session.commit()
                await self._session.refresh(user)
                await self._session.refresh(profile)
                return user, profile
            except IntegrityError:
                await self._session.rollback()
                result = await self._session.execute(stmt)
                user = result.scalar_one()

        profile_stmt = select(UserProfile).where(UserProfile.user_id == user.id)
        profile_res = await self._session.execute(profile_stmt)
        profile = profile_res.scalar_one_or_none()
        if profile is None:
            profile = UserProfile(user_id=user.id)
            self._session.add(profile)
            await self._session.commit()
            await self._session.refresh(profile)
        return user, profile

    async def get_profile_response(self, user: User, profile: UserProfile) -> UserProfileResponse:
        return UserProfileResponse(
            id=user.id,
            auth_user_id=user.auth_user_id,
            email=user.email,
            display_name=profile.display_name,
            dietary_goal=profile.dietary_goal,
            created_at=user.created_at,
            updated_at=profile.updated_at,
        )

    async def update_profile(
        self,
        user: User,
        profile: UserProfile,
        display_name: str | None,
        dietary_goal: str | None,
    ) -> UserProfileResponse:
        profile.display_name = display_name
        profile.dietary_goal = dietary_goal
        await self._session.commit()
        await self._session.refresh(profile)
        return await self.get_profile_response(user, profile)

    async def list_allergies(self, user_id: uuid.UUID) -> list[UserAllergyResponse]:
        stmt = (
            select(UserAllergy, AllergenReference.canonical_name)
            .join(AllergenReference, UserAllergy.allergen_id == AllergenReference.id)
            .where(UserAllergy.user_id == user_id)
            .order_by(UserAllergy.created_at.asc())
        )
        rows = (await self._session.execute(stmt)).all()
        return [
            UserAllergyResponse(
                id=allergy.id,
                allergen_id=allergy.allergen_id,
                canonical_name=canonical_name,
                created_at=allergy.created_at,
            )
            for allergy, canonical_name in rows
        ]

    async def add_allergy(self, user_id: uuid.UUID, allergen_id: str) -> UserAllergyResponse:
        ref = await self._session.get(AllergenReference, allergen_id)
        if ref is None:
            raise AppException(
                code="validation_error",
                message=f"Allergen '{allergen_id}' is not in allergen_reference.",
                status_code=422,
            )

        existing_stmt = select(UserAllergy).where(
            UserAllergy.user_id == user_id,
            UserAllergy.allergen_id == allergen_id,
        )
        if (await self._session.execute(existing_stmt)).scalar_one_or_none() is not None:
            raise AppException(
                code="conflict",
                message=f"Allergy '{allergen_id}' is already declared for this user.",
                status_code=409,
            )

        entry = UserAllergy(user_id=user_id, allergen_id=allergen_id)
        self._session.add(entry)
        await self._session.commit()
        await self._session.refresh(entry)
        return UserAllergyResponse(
            id=entry.id,
            allergen_id=entry.allergen_id,
            canonical_name=ref.canonical_name,
            created_at=entry.created_at,
        )

    async def delete_allergy(self, user_id: uuid.UUID, allergy_id: uuid.UUID) -> None:
        entry = await self._session.get(UserAllergy, allergy_id)
        if entry is None:
            raise AppException(
                code="not_found",
                message="Declared allergy was not found.",
                status_code=404,
            )
        if entry.user_id != user_id:
            raise AppException(
                code="forbidden",
                message="You do not have permission to remove another user's allergy.",
                status_code=403,
            )
        await self._session.delete(entry)
        await self._session.commit()

    async def list_preferences(self, user_id: uuid.UUID) -> list[DietaryPreferenceItem]:
        stmt = (
            select(DietaryPreference)
            .where(DietaryPreference.user_id == user_id)
            .order_by(DietaryPreference.created_at.asc())
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [
            DietaryPreferenceItem(
                id=row.id,
                preference_type=row.preference_type,
                preference_value=row.preference_value,
            )
            for row in rows
        ]

    async def replace_preferences(
        self,
        user_id: uuid.UUID,
        preferences: list[DietaryPreferenceInput],
    ) -> list[DietaryPreferenceItem]:
        await self._session.execute(
            delete(DietaryPreference).where(DietaryPreference.user_id == user_id)
        )
        seen: set[tuple[str, str]] = set()
        new_rows: list[DietaryPreference] = []
        for pref in preferences:
            key = (pref.preference_type, pref.preference_value)
            if key in seen:
                continue
            seen.add(key)
            row = DietaryPreference(
                user_id=user_id,
                preference_type=pref.preference_type,
                preference_value=pref.preference_value,
            )
            self._session.add(row)
            new_rows.append(row)

        await self._session.commit()
        for row in new_rows:
            await self._session.refresh(row)

        return [
            DietaryPreferenceItem(
                id=row.id,
                preference_type=row.preference_type,
                preference_value=row.preference_value,
            )
            for row in new_rows
        ]

    async def record_scan_history(
        self,
        user_id: uuid.UUID,
        barcode: str,
        product_name_snapshot: str | None = None,
    ) -> ScanHistory:
        entry = ScanHistory(
            user_id=user_id,
            barcode=barcode,
            product_name_snapshot=product_name_snapshot,
        )
        self._session.add(entry)
        await self._session.commit()
        await self._session.refresh(entry)
        return entry

    async def list_scan_history(
        self,
        user_id: uuid.UUID,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[ScanHistory], int]:
        total_stmt = select(func.count()).select_from(ScanHistory).where(ScanHistory.user_id == user_id)
        total = int((await self._session.execute(total_stmt)).scalar_one())

        offset = (page - 1) * page_size
        stmt = (
            select(ScanHistory)
            .where(ScanHistory.user_id == user_id)
            .order_by(ScanHistory.scanned_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        items = list((await self._session.execute(stmt)).scalars().all())
        return items, total
