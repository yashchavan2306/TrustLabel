"""Transparent, non-ML same-category alternatives ranking respecting user constraints and unknowns."""

import re
from collections.abc import Sequence

from app.intelligence.allergen_service import analyze_allergens
from app.intelligence.ingredient_matcher import analyze_ingredients
from app.schemas.comparison import (
    AlternativeItem,
    AlternativeProductSummary,
    ProductAlternativesResponse,
)
from app.schemas.product import ProductDetail
from app.schemas.user import DietaryPreferenceItem, UserAllergyResponse

RANKING_METRICS: tuple[tuple[str, str, str], ...] = (
    ("sugars_g", "sugars", "g"),
    ("saturated_fat_g", "saturated fat", "g"),
    ("sodium_mg", "sodium", "mg"),
    ("salt_g", "salt", "g"),
    ("energy_kcal", "energy", "kcal"),
)

AVOIDANCE_KEYWORDS: dict[str, tuple[str, ...]] = {
    "palm_oil": ("palm oil", "palmolein", "palm olein", "palm kernel"),
    "artificial_sweeteners": ("aspartame", "acesulfame", "sucralose", "saccharin", "950", "951", "955"),
}


def _passes_user_constraints(
    candidate: ProductDetail,
    user_allergies: Sequence[UserAllergyResponse],
    user_preferences: Sequence[DietaryPreferenceItem],
) -> tuple[bool, str | None]:
    ing_res = analyze_ingredients(candidate.ingredients.source_text)
    alg_res = analyze_allergens(candidate, ingredient_analysis=ing_res)
    alg_states = {f.allergen: f.state for f in alg_res.findings}

    # Allergy constraints: unknown, conflicting, may_contain, and contains are ALL excluded
    for allergy in user_allergies:
        state = alg_states.get(allergy.allergen_id, "unknown")
        if state != "not_declared":
            return False, None

    # Dietary & ingredient-avoidance preferences: missing ingredients cannot confirm -> exclude
    if user_preferences:
        source_text = (candidate.ingredients.source_text or "").lower()
        if not source_text.strip():
            return False, None

        for pref in user_preferences:
            ptype = pref.preference_type.lower()
            pval = pref.preference_value.lower()
            if ptype == "ingredient_avoidance":
                keywords = AVOIDANCE_KEYWORDS.get(pval, (pval.replace("_", " "),))
                if any(re.search(rf"\b{re.escape(kw)}\b", source_text) for kw in keywords):
                    return False, None
            elif ptype == "diet":
                if pval == "vegan":
                    for animal_allergen in ("milk", "eggs", "fish", "crustaceans"):
                        if alg_states.get(animal_allergen, "unknown") != "not_declared":
                            return False, None
                elif pval == "vegetarian":
                    for meat_allergen in ("fish", "crustaceans"):
                        if alg_states.get(meat_allergen, "unknown") != "not_declared":
                            return False, None

    if user_allergies:
        checked = ", ".join(a.allergen_id for a in user_allergies)
        return True, f"user-declared allergen(s) ({checked}) not declared in available label data"
    return True, None


def find_alternatives(
    target: ProductDetail,
    candidates: Sequence[ProductDetail],
    user_allergies: Sequence[UserAllergyResponse] = (),
    user_preferences: Sequence[DietaryPreferenceItem] = (),
    limit: int = 5,
) -> ProductAlternativesResponse:
    """Rank same-category alternatives on the same nutrition basis without ML."""
    target_basis = target.nutrition.basis
    target_cats = {c.strip().lower(): c.strip() for c in target.categories if c.strip()}
    if target_basis not in ("100g", "100ml") or not target_cats:
        return ProductAlternativesResponse(items=[])

    scored: list[tuple[tuple[int, float, int, str], AlternativeItem]] = []

    for candidate in candidates:
        if candidate.barcode == target.barcode:
            continue

        cand_cats = {c.strip().lower() for c in candidate.categories if c.strip()}
        shared_keys = sorted(set(target_cats) & cand_cats)
        if not shared_keys:
            continue

        if candidate.nutrition.basis != target_basis:
            continue

        passed, constraint_note = _passes_user_constraints(
            candidate=candidate,
            user_allergies=user_allergies,
            user_preferences=user_preferences,
        )
        if not passed:
            continue

        improvements: list[str] = []
        tradeoff_count = 0
        total_rel_reduction = 0.0

        for field, label, unit in RANKING_METRICS:
            t_val = getattr(target.nutrition, field)
            c_val = getattr(candidate.nutrition, field)
            if t_val is None or c_val is None:
                continue
            if c_val < t_val:
                rel = (t_val - c_val) / max(t_val, 1e-6)
                total_rel_reduction += rel
                improvements.append(f"lower {label} ({c_val}{unit} vs {t_val}{unit} per {target_basis})")
            elif c_val > t_val * 1.15:
                tradeoff_count += 1

        if not improvements or len(improvements) <= tradeoff_count:
            continue

        completeness = sum(
            1
            for field, _, _ in RANKING_METRICS
            if getattr(candidate.nutrition, field) is not None
        )
        shared_category_label = target_cats[shared_keys[0]]
        reason = f"In category '{shared_category_label}': " + ", ".join(improvements[:3]) + "."
        if constraint_note:
            reason += f" Constraint check: {constraint_note} (not a safety guarantee)."

        rank_key = (-len(improvements), -round(total_rel_reduction, 4), -completeness, candidate.barcode)
        scored.append(
            (
                rank_key,
                AlternativeItem(
                    product=AlternativeProductSummary(
                        barcode=candidate.barcode,
                        name=candidate.name,
                        brand=candidate.brand,
                        categories=candidate.categories,
                        image_url=candidate.image_url,
                    ),
                    reason=reason,
                ),
            )
        )

    scored.sort(key=lambda pair: pair[0])
    return ProductAlternativesResponse(items=[item for _, item in scored[:limit]])
