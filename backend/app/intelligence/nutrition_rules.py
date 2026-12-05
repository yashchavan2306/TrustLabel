"""Configurable nutrition threshold rules with source, jurisdiction, category, and version.

Thresholds marked `is_placeholder=True` use `PLACEHOLDER: verify` in `source`
until verified against an authoritative regulatory reference (e.g. FSSAI / WHO).
"""

from dataclasses import dataclass
from typing import Literal

from app.intelligence.rule_versions import NUTRITION_RULE_VERSION


@dataclass(frozen=True)
class NutrientThreshold:
    field: str
    unit: str
    basis: Literal["100g", "100ml"]
    value: float
    comparator: Literal["gt"]
    source: str
    jurisdiction: str
    category: str
    version: str
    is_placeholder: bool = True


DEFAULT_NUTRITION_THRESHOLDS: tuple[NutrientThreshold, ...] = (
    NutrientThreshold(
        field="sugars_g",
        unit="g",
        basis="100g",
        value=10.0,
        comparator="gt",
        source="PLACEHOLDER: verify (intended: FSSAI / WHO general sugars threshold)",
        jurisdiction="IN / Global (PLACEHOLDER)",
        category="general",
        version=NUTRITION_RULE_VERSION,
        is_placeholder=True,
    ),
    NutrientThreshold(
        field="sugars_g",
        unit="g",
        basis="100ml",
        value=5.0,
        comparator="gt",
        source="PLACEHOLDER: verify (intended: beverage sugars threshold)",
        jurisdiction="IN / Global (PLACEHOLDER)",
        category="beverages",
        version=NUTRITION_RULE_VERSION,
        is_placeholder=True,
    ),
    NutrientThreshold(
        field="fat_g",
        unit="g",
        basis="100g",
        value=17.5,
        comparator="gt",
        source="PLACEHOLDER: verify (intended: general total fat threshold)",
        jurisdiction="IN / Global (PLACEHOLDER)",
        category="general",
        version=NUTRITION_RULE_VERSION,
        is_placeholder=True,
    ),
    NutrientThreshold(
        field="saturated_fat_g",
        unit="g",
        basis="100g",
        value=5.0,
        comparator="gt",
        source="PLACEHOLDER: verify (intended: general saturated fat threshold)",
        jurisdiction="IN / Global (PLACEHOLDER)",
        category="general",
        version=NUTRITION_RULE_VERSION,
        is_placeholder=True,
    ),
    NutrientThreshold(
        field="sodium_mg",
        unit="mg",
        basis="100g",
        value=600.0,
        comparator="gt",
        source="PLACEHOLDER: verify (intended: general sodium threshold)",
        jurisdiction="IN / Global (PLACEHOLDER)",
        category="general",
        version=NUTRITION_RULE_VERSION,
        is_placeholder=True,
    ),
    NutrientThreshold(
        field="salt_g",
        unit="g",
        basis="100g",
        value=1.5,
        comparator="gt",
        source="PLACEHOLDER: verify (intended: general salt threshold, 600mg sodium x 2.5)",
        jurisdiction="IN / Global (PLACEHOLDER)",
        category="general",
        version=NUTRITION_RULE_VERSION,
        is_placeholder=True,
    ),
)


def select_threshold(
    field: str,
    basis: str | None,
    categories: list[str] | None = None,
    thresholds: tuple[NutrientThreshold, ...] | list[NutrientThreshold] = DEFAULT_NUTRITION_THRESHOLDS,
) -> NutrientThreshold | None:
    """Pick the most specific threshold matching field, basis, and optional category."""
    if basis not in ("100g", "100ml"):
        return None

    normalized_cats = {c.strip().lower() for c in (categories or []) if c.strip()}
    candidates = [t for t in thresholds if t.field == field and t.basis == basis]
    if not candidates:
        return None

    for candidate in candidates:
        if candidate.category != "general" and any(
            candidate.category.lower() in cat for cat in normalized_cats
        ):
            return candidate

    for candidate in candidates:
        if candidate.category == "general":
            return candidate

    return None
