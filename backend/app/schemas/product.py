"""Pydantic v2 schemas for normalized products, provenance, and API contract responses."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class NormalizedIngredient(BaseModel):
    name: str
    match_status: Literal["reference_match", "unmatched"] = "unmatched"
    function: str | None = None
    ins_code: str | None = None


class ProductIngredients(BaseModel):
    source_text: str | None = None
    normalized: list[NormalizedIngredient] = Field(default_factory=list)


class ProductNutrition(BaseModel):
    basis: Literal["100g", "100ml", "serving"] | None = None
    energy_kcal: float | None = None
    carbohydrates_g: float | None = None
    sugars_g: float | None = None
    fat_g: float | None = None
    saturated_fat_g: float | None = None
    protein_g: float | None = None
    fibre_g: float | None = None
    sodium_mg: float | None = None
    salt_g: float | None = None


class ProductAllergens(BaseModel):
    declared: list[str] = Field(default_factory=list)
    traces: list[str] = Field(default_factory=list)
    unknown: bool = True


class ProductDetail(BaseModel):
    barcode: str
    name: str | None = None
    brand: str | None = None
    categories: list[str] = Field(default_factory=list)
    image_url: str | None = None
    ingredients: ProductIngredients = Field(default_factory=ProductIngredients)
    nutrition: ProductNutrition = Field(default_factory=ProductNutrition)
    allergens: ProductAllergens = Field(default_factory=ProductAllergens)


class ProductSourceInfo(BaseModel):
    name: Literal["open_food_facts", "user_submission"] = "open_food_facts"
    fetched_at: datetime
    last_modified: datetime | None = None
    verification_status: Literal["source_record", "verified_submission"] = "source_record"
    reviewer_id: str | None = None
    submission_id: str | None = None


class DataQualityInfo(BaseModel):
    status: Literal["complete", "partial", "poor"]
    missing_fields: list[str] = Field(default_factory=list)


class ProductLookupResponse(BaseModel):
    """Contract response for GET /api/v1/products/{barcode}."""

    status: Literal["found", "stale"]
    freshness_warning: str | None = None
    product: ProductDetail
    source: ProductSourceInfo
    data_quality: DataQualityInfo


# --- Internal MongoDB storage & provenance models ---


class OriginalNutritionValue(BaseModel):
    field: str
    value: float | int | str | None = None
    unit: str | None = None
    basis: str | None = None
    converted_to_field: str | None = None
    converted_value: float | None = None
    converted_unit: str | None = None
    conversion_note: str | None = None


class NormalizationConflict(BaseModel):
    field: str
    reason: str
    raw_values: dict[str, Any] = Field(default_factory=dict)


class ProductProvenance(BaseModel):
    name: Literal["open_food_facts", "user_submission"] = "open_food_facts"
    product_code: str
    fetched_at: datetime
    last_modified: datetime | None = None
    verification_status: Literal["source_record", "verified_submission"] = "source_record"
    reviewer_id: str | None = None
    submission_id: str | None = None


class InternalDataQuality(BaseModel):
    status: Literal["complete", "partial", "poor"]
    missing_fields: list[str] = Field(default_factory=list)
    conflicts: list[NormalizationConflict] = Field(default_factory=list)


class NormalizedProductDocument(BaseModel):
    """Internal MongoDB `products` document schema."""

    model_config = ConfigDict(populate_by_name=True)

    id: str = Field(alias="_id")
    product: ProductDetail
    original_nutrition: list[OriginalNutritionValue] = Field(default_factory=list)
    source: ProductProvenance
    data_quality: InternalDataQuality
    schema_version: str = "1.0"


class ProductSourceDocument(BaseModel):
    """Internal MongoDB `product_sources` document preserving raw source payloads."""

    source: Literal["open_food_facts"] = "open_food_facts"
    barcode: str
    product_code: str
    fetched_at: datetime
    last_modified: datetime | None = None
    verification_status: Literal["source_record"] = "source_record"
    raw_payload: dict[str, Any]
    schema_version: str = "1.0"
