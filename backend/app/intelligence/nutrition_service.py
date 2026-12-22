"""Deterministic nutrition analysis engine."""

from collections.abc import Sequence
from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.nutrition_rules import (
    DEFAULT_NUTRITION_THRESHOLDS,
    NutrientThreshold,
    select_threshold,
)
from app.intelligence.rule_versions import NUTRITION_RULE_VERSION
from app.schemas.product import ProductNutrition

SALT_FROM_SODIUM_FACTOR = 2.5

ANALYZED_NUTRIENTS: tuple[tuple[str, str, str], ...] = (
    ("energy_kcal", "Energy", "kcal"),
    ("carbohydrates_g", "Carbohydrates", "g"),
    ("sugars_g", "Total sugars", "g"),
    ("fat_g", "Total fat", "g"),
    ("saturated_fat_g", "Saturated fat", "g"),
    ("protein_g", "Protein", "g"),
    ("fibre_g", "Dietary fibre", "g"),
    ("sodium_mg", "Sodium", "mg"),
    ("salt_g", "Salt", "g"),
)


class ThresholdInfo(BaseModel):
    value: float | None = None
    source: str | None = None
    jurisdiction: str | None = None
    category: str | None = None
    version: str = NUTRITION_RULE_VERSION


class NutritionFinding(BaseModel):
    field: str
    value: float | None = None
    unit: str
    basis: Literal["100g", "100ml", "serving"] | None = None
    status: Literal["above_threshold", "within_threshold", "not_available"]
    threshold: ThresholdInfo | None = None
    explanation: str


class NutritionAnalysisResult(BaseModel):
    rule_version: str = NUTRITION_RULE_VERSION
    findings: list[NutritionFinding] = Field(default_factory=list)
    missing_value_warnings: list[str] = Field(default_factory=list)
    conversions_applied: list[str] = Field(default_factory=list)


def analyze_nutrition(
    nutrition: ProductNutrition,
    categories: list[str] | None = None,
    thresholds: Sequence[NutrientThreshold] = DEFAULT_NUTRITION_THRESHOLDS,
) -> NutritionAnalysisResult:
    """Analyze product nutrition deterministically against configured thresholds.

    Rules:
    - Missing values remain `null` and emit `not_available` with a warning (never treated as 0).
    - Per-serving data is never compared against per-100g/100ml thresholds without conversion.
    - Added sugar is never inferred from total sugars.
    - Sodium and salt remain distinct; any documented conversion uses salt (g) = sodium (g) * 2.5.
    """
    findings: list[NutritionFinding] = []
    warnings: list[str] = []
    conversions: list[str] = []

    basis = nutrition.basis
    if basis is None:
        warnings.append("Nutrition measurement basis is not available; threshold comparisons skipped.")
    elif basis == "serving":
        warnings.append(
            "Nutrition values are reported per serving; per-100g/100ml thresholds were not applied without conversion."
        )

    for field, label, unit in ANALYZED_NUTRIENTS:
        value = getattr(nutrition, field)
        threshold = select_threshold(
            field=field,
            basis=basis,
            categories=categories,
            thresholds=list(thresholds),
        )

        if value is None or basis is None:
            warnings.append(f"{label} ({field}) is not available in the label data.")
            findings.append(
                NutritionFinding(
                    field=field,
                    value=None,
                    unit=unit,
                    basis=basis,
                    status="not_available",
                    threshold=None,
                    explanation=(
                        f"{label} is not available in the provided nutrition data; missing values are not treated as zero."
                    ),
                )
            )
            continue

        if basis == "serving":
            findings.append(
                NutritionFinding(
                    field=field,
                    value=value,
                    unit=unit,
                    basis=basis,
                    status="not_available",
                    threshold=None,
                    explanation=(
                        f"{label} is {value} {unit} per serving. Per-100g/100ml thresholds cannot be compared without serving-weight conversion."
                    ),
                )
            )
            continue

        if threshold is None:
            findings.append(
                NutritionFinding(
                    field=field,
                    value=value,
                    unit=unit,
                    basis=basis,
                    status="within_threshold",
                    threshold=None,
                    explanation=(
                        f"{label} is {value} {unit} per {basis}. No upper threshold is configured for this nutrient."
                    ),
                )
            )
            continue

        threshold_info = ThresholdInfo(
            value=threshold.value,
            source=threshold.source,
            jurisdiction=threshold.jurisdiction,
            category=threshold.category,
            version=threshold.version,
        )
        if value > threshold.value:
            findings.append(
                NutritionFinding(
                    field=field,
                    value=value,
                    unit=unit,
                    basis=basis,
                    status="above_threshold",
                    threshold=threshold_info,
                    explanation=(
                        f"{label} is {value} {unit} per {basis}, which is above the configured threshold of "
                        f"{threshold.value} {threshold.unit} ({threshold.category}, rule v{threshold.version})."
                    ),
                )
            )
        else:
            findings.append(
                NutritionFinding(
                    field=field,
                    value=value,
                    unit=unit,
                    basis=basis,
                    status="within_threshold",
                    threshold=threshold_info,
                    explanation=(
                        f"{label} is {value} {unit} per {basis}, which is within the configured threshold of "
                        f"{threshold.value} {threshold.unit} ({threshold.category}, rule v{threshold.version})."
                    ),
                )
            )

    # Documented sodium <-> salt equivalence note when only one is declared
    if basis is not None:
        if nutrition.sodium_mg is not None and nutrition.salt_g is None:
            salt_eq = round((nutrition.sodium_mg / 1000.0) * SALT_FROM_SODIUM_FACTOR, 3)
            conversions.append(
                f"Documented salt equivalent from declared sodium ({nutrition.sodium_mg} mg per {basis}): "
                f"{salt_eq} g using formula salt (g) = sodium (g) x 2.5."
            )
        elif nutrition.salt_g is not None and nutrition.sodium_mg is None:
            sodium_eq = round((nutrition.salt_g / SALT_FROM_SODIUM_FACTOR) * 1000.0, 2)
            conversions.append(
                f"Documented sodium equivalent from declared salt ({nutrition.salt_g} g per {basis}): "
                f"{sodium_eq} mg using formula sodium (g) = salt (g) / 2.5."
            )

    return NutritionAnalysisResult(
        rule_version=NUTRITION_RULE_VERSION,
        findings=findings,
        missing_value_warnings=warnings,
        conversions_applied=conversions,
    )
