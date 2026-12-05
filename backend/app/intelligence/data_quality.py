"""Deterministic data quality assessment for normalized product records."""

from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.rule_versions import DATA_QUALITY_RULE_VERSION
from app.schemas.product import ProductDetail, ProductNutrition

CORE_NUTRITION_FIELDS = (
    "energy_kcal",
    "carbohydrates_g",
    "sugars_g",
    "fat_g",
    "saturated_fat_g",
    "protein_g",
    "fibre_g",
    "sodium_mg",
    "salt_g",
)


class DataQualityAssessment(BaseModel):
    status: Literal["complete", "partial", "poor"]
    ingredients_available: bool
    nutrition_available: bool
    allergens_available: bool
    image_available: bool
    missing_fields: list[str] = Field(default_factory=list)
    rule_version: str = DATA_QUALITY_RULE_VERSION


def _has_usable_nutrition(nutrition: ProductNutrition) -> bool:
    if nutrition.basis is None:
        return False
    return any(getattr(nutrition, field) is not None for field in CORE_NUTRITION_FIELDS)


def assess_data_quality(product: ProductDetail) -> DataQualityAssessment:
    """Assess completeness of identity, ingredients, nutrition, allergens, and image."""
    missing: list[str] = []

    if product.name is None:
        missing.append("name")
    if product.brand is None:
        missing.append("brand")

    ingredients_available = bool(product.ingredients.source_text)
    if not ingredients_available:
        missing.append("ingredients_text")

    image_available = bool(product.image_url)
    if not image_available:
        missing.append("image_url")

    nutrition_available = _has_usable_nutrition(product.nutrition)
    if product.nutrition.basis is None:
        missing.append("nutrition.basis")
    for field in CORE_NUTRITION_FIELDS:
        if getattr(product.nutrition, field) is None:
            missing.append(f"nutrition.{field}")

    allergens_available = not product.allergens.unknown
    if not allergens_available:
        missing.append("allergens")

    core_nutrition_complete = all(
        getattr(product.nutrition, field) is not None
        for field in ("energy_kcal", "sugars_g", "fat_g", "saturated_fat_g", "protein_g")
    ) and (
        product.nutrition.sodium_mg is not None
        or product.nutrition.salt_g is not None
    )

    if (
        product.name is not None
        and ingredients_available
        and core_nutrition_complete
        and allergens_available
        and image_available
    ):
        status: Literal["complete", "partial", "poor"] = "complete"
    elif (
        product.name is None
        or (not ingredients_available and not nutrition_available and not allergens_available)
    ):
        status = "poor"
    else:
        status = "partial"

    return DataQualityAssessment(
        status=status,
        ingredients_available=ingredients_available,
        nutrition_available=nutrition_available,
        allergens_available=allergens_available,
        image_available=image_available,
        missing_fields=missing,
        rule_version=DATA_QUALITY_RULE_VERSION,
    )
