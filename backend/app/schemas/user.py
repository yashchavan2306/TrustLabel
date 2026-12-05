"""Pydantic schemas for authenticated user profiles, allergies, preferences, and scan history."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class UserProfileResponse(BaseModel):
    id: uuid.UUID
    auth_user_id: str
    email: str | None = None
    display_name: str | None = None
    dietary_goal: str | None = None
    created_at: datetime
    updated_at: datetime


class UpdateUserProfileRequest(BaseModel):
    display_name: str | None = Field(default=None, max_length=120)
    dietary_goal: str | None = Field(default=None, max_length=120)


class UserAllergyResponse(BaseModel):
    id: uuid.UUID
    allergen_id: str
    canonical_name: str
    created_at: datetime


class UserAllergyListResponse(BaseModel):
    items: list[UserAllergyResponse] = Field(default_factory=list)


class AddUserAllergyRequest(BaseModel):
    allergen_id: str = Field(..., min_length=1, max_length=64)

    @field_validator("allergen_id")
    @classmethod
    def normalize_allergen_id(cls, value: str) -> str:
        return value.strip().lower()


class DietaryPreferenceItem(BaseModel):
    id: uuid.UUID
    preference_type: str
    preference_value: str


class DietaryPreferenceListResponse(BaseModel):
    items: list[DietaryPreferenceItem] = Field(default_factory=list)


class DietaryPreferenceInput(BaseModel):
    preference_type: str = Field(..., min_length=1, max_length=64)
    preference_value: str = Field(..., min_length=1, max_length=128)

    @field_validator("preference_type", "preference_value")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Must not be blank.")
        return cleaned


class UpdateDietaryPreferencesRequest(BaseModel):
    preferences: list[DietaryPreferenceInput] = Field(default_factory=list)


class ScanHistoryItemResponse(BaseModel):
    id: uuid.UUID
    barcode: str
    product_name: str | None = None
    brand: str | None = None
    image_url: str | None = None
    scanned_at: datetime


class ScanHistoryListResponse(BaseModel):
    items: list[ScanHistoryItemResponse] = Field(default_factory=list)
    page: int
    page_size: int
    total: int
