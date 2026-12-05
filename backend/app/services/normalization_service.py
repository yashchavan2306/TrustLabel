"""Deterministic normalization of Open Food Facts payloads to internal product schema."""

import re
from datetime import datetime, timezone
from typing import Any, Literal

from app.schemas.product import (
    InternalDataQuality,
    NormalizationConflict,
    NormalizedIngredient,
    NormalizedProductDocument,
    OriginalNutritionValue,
    ProductAllergens,
    ProductDetail,
    ProductIngredients,
    ProductNutrition,
    ProductProvenance,
)

SCHEMA_VERSION = "1.0"
KJ_PER_KCAL = 4.184
MG_PER_G = 1000.0
SALT_TO_SODIUM_FACTOR = 2.5

_PERCENTAGE_SUFFIX_RE = re.compile(r"\s*\(\s*\d+(?:[.,]\d+)?\s*%\s*\)\s*$")


def _clean_str(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    stripped = value.strip()
    return stripped or None


def _to_float(value: Any) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if num != num:  # NaN guard
        return None
    return num


def _parse_unix_timestamp(raw_ts: Any) -> datetime | None:
    if raw_ts is None or isinstance(raw_ts, bool):
        return None
    try:
        return datetime.fromtimestamp(float(raw_ts), tz=timezone.utc)
    except (TypeError, ValueError, OSError):
        return None


def _dedupe_preserve_order(items: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result


def split_ingredient_text(source_text: str) -> list[str]:
    """Split ingredient text on top-level separators, preserving nested parentheses/brackets."""
    tokens: list[str] = []
    current: list[str] = []
    paren_depth = 0
    bracket_depth = 0

    for ch in source_text:
        if ch == "(":
            paren_depth += 1
            current.append(ch)
        elif ch == ")":
            paren_depth = max(0, paren_depth - 1)
            current.append(ch)
        elif ch == "[":
            bracket_depth += 1
            current.append(ch)
        elif ch == "]":
            bracket_depth = max(0, bracket_depth - 1)
            current.append(ch)
        elif ch in {",", ";"} and paren_depth == 0 and bracket_depth == 0:
            segment = "".join(current).strip().rstrip(".")
            if segment:
                tokens.append(segment)
            current = []
        else:
            current.append(ch)

    trailing = "".join(current).strip().rstrip(".")
    if trailing:
        tokens.append(trailing)
    return tokens


def _normalize_ingredients(product: dict[str, Any]) -> ProductIngredients:
    source_text = _clean_str(product.get("ingredients_text")) or _clean_str(
        product.get("ingredients_text_en")
    )
    if not source_text:
        return ProductIngredients(source_text=None, normalized=[])

    normalized: list[NormalizedIngredient] = []
    for raw_segment in split_ingredient_text(source_text):
        cleaned = _PERCENTAGE_SUFFIX_RE.sub("", raw_segment).strip()
        if cleaned:
            normalized.append(
                NormalizedIngredient(
                    name=cleaned,
                    match_status="unmatched",
                    function=None,
                    ins_code=None,
                )
            )
    return ProductIngredients(source_text=source_text, normalized=normalized)


def _extract_categories(product: dict[str, Any]) -> list[str]:
    raw_categories = _clean_str(product.get("categories"))
    if raw_categories:
        cats = [c.strip() for c in raw_categories.split(",") if c.strip()]
        return _dedupe_preserve_order(cats)

    tags = product.get("categories_tags")
    if isinstance(tags, list):
        cats = []
        for tag in tags:
            if isinstance(tag, str) and tag.strip():
                cleaned = tag.split(":", 1)[-1].replace("-", " ").strip().capitalize()
                if cleaned:
                    cats.append(cleaned)
        return _dedupe_preserve_order(cats)
    return []


def _determine_basis(
    product: dict[str, Any],
    nutriments: dict[str, Any],
) -> tuple[Literal["100g", "100ml", "serving"] | None, str | None]:
    per = _clean_str(product.get("nutrition_data_per"))
    has_100g = any(k.endswith("_100g") for k in nutriments)
    has_serving = any(k.endswith("_serving") for k in nutriments)

    if per == "100ml":
        return ("100ml", "_100g") if has_100g else (None, None)
    if per == "100g":
        return ("100g", "_100g") if has_100g else (None, None)
    if per == "serving":
        return ("serving", "_serving") if has_serving else (None, None)

    if has_100g:
        return "100g", "_100g"
    if has_serving:
        return "serving", "_serving"
    return None, None


def _normalize_nutrition(
    product: dict[str, Any],
) -> tuple[ProductNutrition, list[OriginalNutritionValue], list[NormalizationConflict]]:
    nutriments = product.get("nutriments")
    if not isinstance(nutriments, dict) or not nutriments:
        return ProductNutrition(basis=None), [], []

    basis, suffix = _determine_basis(product, nutriments)
    if basis is None or suffix is None:
        return ProductNutrition(basis=None), [], []

    originals: list[OriginalNutritionValue] = []
    conflicts: list[NormalizationConflict] = []

    def _read_nutrient(
        off_key: str,
        target_field: str,
        default_unit: str,
    ) -> float | None:
        raw_val = _to_float(nutriments.get(f"{off_key}{suffix}"))
        if raw_val is None:
            return None

        label_unit = _clean_str(nutriments.get(f"{off_key}_unit"))
        originals.append(
            OriginalNutritionValue(
                field=f"{off_key}{suffix}",
                value=raw_val,
                unit=default_unit,
                basis=basis,
                conversion_note=(
                    f"Label unit reported as '{label_unit}'; OFF {suffix} key is normalized to {default_unit}."
                    if label_unit and label_unit != default_unit
                    else None
                ),
            )
        )
        if raw_val < 0:
            conflicts.append(
                NormalizationConflict(
                    field=f"nutrition.{target_field}",
                    reason="Negative nutrient value in source payload; treated as null.",
                    raw_values={f"{off_key}{suffix}": raw_val},
                )
            )
            return None
        if basis in ("100g", "100ml") and raw_val > 100.0:
            conflicts.append(
                NormalizationConflict(
                    field=f"nutrition.{target_field}",
                    reason="Nutrient per 100g/100ml exceeds 100g.",
                    raw_values={f"{off_key}{suffix}": raw_val},
                )
            )
        return round(raw_val, 4)

    # Energy: prefer kcal, safely convert kJ -> kcal if kcal missing
    energy_kcal = _to_float(nutriments.get(f"energy-kcal{suffix}"))
    energy_kj = _to_float(nutriments.get(f"energy-kj{suffix}"))
    if energy_kj is None:
        raw_energy = _to_float(nutriments.get(f"energy{suffix}"))
        raw_energy_unit = (_clean_str(nutriments.get("energy_unit")) or "kJ").lower()
        if raw_energy is not None:
            if raw_energy_unit == "kcal" and energy_kcal is None:
                energy_kcal = raw_energy
            elif raw_energy_unit == "kj":
                energy_kj = raw_energy

    if energy_kcal is not None:
        originals.append(
            OriginalNutritionValue(
                field=f"energy-kcal{suffix}",
                value=energy_kcal,
                unit="kcal",
                basis=basis,
            )
        )
        if energy_kcal < 0:
            conflicts.append(
                NormalizationConflict(
                    field="nutrition.energy_kcal",
                    reason="Negative energy value in source payload; treated as null.",
                    raw_values={f"energy-kcal{suffix}": energy_kcal},
                )
            )
            energy_kcal = None
        else:
            energy_kcal = round(energy_kcal, 2)

    if energy_kj is not None:
        converted_kcal = round(energy_kj / KJ_PER_KCAL, 2) if energy_kj >= 0 else None
        originals.append(
            OriginalNutritionValue(
                field=f"energy-kj{suffix}",
                value=energy_kj,
                unit="kJ",
                basis=basis,
                converted_to_field="energy_kcal",
                converted_value=converted_kcal,
                converted_unit="kcal",
                conversion_note="1 kcal = 4.184 kJ",
            )
        )
        if energy_kj < 0:
            conflicts.append(
                NormalizationConflict(
                    field="nutrition.energy_kcal",
                    reason="Negative kJ energy value in source payload.",
                    raw_values={f"energy-kj{suffix}": energy_kj},
                )
            )
        elif energy_kcal is None:
            energy_kcal = converted_kcal
        elif converted_kcal is not None and max(energy_kcal, converted_kcal) > 20:
            rel_diff = abs(energy_kcal - converted_kcal) / max(energy_kcal, converted_kcal)
            if rel_diff > 0.10:
                conflicts.append(
                    NormalizationConflict(
                        field="nutrition.energy_kcal",
                        reason="Source kcal and kJ values disagree by more than 10%.",
                        raw_values={
                            "energy_kcal": energy_kcal,
                            "energy_kj": energy_kj,
                            "converted_kcal": converted_kcal,
                        },
                    )
                )

    carbohydrates_g = _read_nutrient("carbohydrates", "carbohydrates_g", "g")
    sugars_g = _read_nutrient("sugars", "sugars_g", "g")
    fat_g = _read_nutrient("fat", "fat_g", "g")
    saturated_fat_g = _read_nutrient("saturated-fat", "saturated_fat_g", "g")
    protein_g = _read_nutrient("proteins", "protein_g", "g")
    fibre_g = _read_nutrient("fiber", "fibre_g", "g")

    # Keep sodium and salt strictly distinct; convert OFF sodium_100g (grams) -> sodium_mg
    sodium_g_raw = _to_float(nutriments.get(f"sodium{suffix}"))
    sodium_mg: float | None = None
    if sodium_g_raw is not None:
        if sodium_g_raw < 0:
            originals.append(
                OriginalNutritionValue(
                    field=f"sodium{suffix}",
                    value=sodium_g_raw,
                    unit="g",
                    basis=basis,
                )
            )
            conflicts.append(
                NormalizationConflict(
                    field="nutrition.sodium_mg",
                    reason="Negative sodium value in source payload; treated as null.",
                    raw_values={f"sodium{suffix}": sodium_g_raw},
                )
            )
        else:
            sodium_mg = round(sodium_g_raw * MG_PER_G, 2)
            originals.append(
                OriginalNutritionValue(
                    field=f"sodium{suffix}",
                    value=sodium_g_raw,
                    unit="g",
                    basis=basis,
                    converted_to_field="sodium_mg",
                    converted_value=sodium_mg,
                    converted_unit="mg",
                    conversion_note="1 g = 1000 mg (OFF _100g/_serving sodium is in grams)",
                )
            )

    salt_g = _read_nutrient("salt", "salt_g", "g")

    # Cross-field consistency checks (preserve values, flag conflicts)
    if carbohydrates_g is not None and sugars_g is not None and sugars_g > carbohydrates_g + 0.1:
        conflicts.append(
            NormalizationConflict(
                field="nutrition.sugars_g",
                reason="Sugars exceed total carbohydrates.",
                raw_values={"sugars_g": sugars_g, "carbohydrates_g": carbohydrates_g},
            )
        )
    if fat_g is not None and saturated_fat_g is not None and saturated_fat_g > fat_g + 0.1:
        conflicts.append(
            NormalizationConflict(
                field="nutrition.saturated_fat_g",
                reason="Saturated fat exceeds total fat.",
                raw_values={"saturated_fat_g": saturated_fat_g, "fat_g": fat_g},
            )
        )
    if sodium_mg is not None and salt_g is not None:
        expected_salt_g = round((sodium_mg / MG_PER_G) * SALT_TO_SODIUM_FACTOR, 3)
        if abs(salt_g - expected_salt_g) > 0.25 and (
            max(salt_g, expected_salt_g) == 0
            or abs(salt_g - expected_salt_g) / max(salt_g, expected_salt_g) > 0.15
        ):
            conflicts.append(
                NormalizationConflict(
                    field="nutrition.sodium_mg/salt_g",
                    reason="Declared sodium and salt diverge from salt = sodium * 2.5.",
                    raw_values={
                        "sodium_mg": sodium_mg,
                        "salt_g": salt_g,
                        "expected_salt_g": expected_salt_g,
                    },
                )
            )

    return (
        ProductNutrition(
            basis=basis,
            energy_kcal=energy_kcal,
            carbohydrates_g=carbohydrates_g,
            sugars_g=sugars_g,
            fat_g=fat_g,
            saturated_fat_g=saturated_fat_g,
            protein_g=protein_g,
            fibre_g=fibre_g,
            sodium_mg=sodium_mg,
            salt_g=salt_g,
        ),
        originals,
        conflicts,
    )


def _normalize_allergens(product: dict[str, Any]) -> ProductAllergens:
    raw_declared = product.get("allergens_tags")
    declared = (
        _dedupe_preserve_order(
            [t.strip() for t in raw_declared if isinstance(t, str) and t.strip()]
        )
        if isinstance(raw_declared, list)
        else []
    )

    raw_traces = product.get("traces_tags")
    traces = (
        _dedupe_preserve_order(
            [t.strip() for t in raw_traces if isinstance(t, str) and t.strip()]
        )
        if isinstance(raw_traces, list)
        else []
    )

    states_tags = product.get("states_tags")
    allergens_completed = isinstance(states_tags, list) and "en:allergens-completed" in states_tags

    # A missing allergen declaration is NEVER proof of no allergens.
    unknown = not bool(declared) and not allergens_completed
    return ProductAllergens(declared=declared, traces=traces, unknown=unknown)


def _assess_data_quality(
    product_detail: ProductDetail,
    conflicts: list[NormalizationConflict],
) -> InternalDataQuality:
    missing: list[str] = []

    if product_detail.name is None:
        missing.append("name")
    if product_detail.brand is None:
        missing.append("brand")
    if product_detail.ingredients.source_text is None:
        missing.append("ingredients_text")

    nutrition_fields = [
        "energy_kcal",
        "carbohydrates_g",
        "sugars_g",
        "fat_g",
        "saturated_fat_g",
        "protein_g",
        "fibre_g",
        "sodium_mg",
        "salt_g",
    ]
    if product_detail.nutrition.basis is None:
        missing.append("nutrition.basis")
    for field in nutrition_fields:
        if getattr(product_detail.nutrition, field) is None:
            missing.append(f"nutrition.{field}")

    if product_detail.allergens.unknown:
        missing.append("allergens")

    core_nutrition_present = all(
        getattr(product_detail.nutrition, f) is not None
        for f in ("energy_kcal", "sugars_g", "fat_g", "saturated_fat_g", "protein_g")
    ) and (
        product_detail.nutrition.sodium_mg is not None
        or product_detail.nutrition.salt_g is not None
    )

    if (
        product_detail.name is not None
        and product_detail.ingredients.source_text is not None
        and product_detail.nutrition.basis is not None
        and core_nutrition_present
        and not product_detail.allergens.unknown
    ):
        status: Literal["complete", "partial", "poor"] = "complete"
    elif (
        product_detail.name is None
        or (
            product_detail.ingredients.source_text is None
            and product_detail.nutrition.basis is None
            and product_detail.allergens.unknown
        )
    ):
        status = "poor"
    else:
        status = "partial"

    return InternalDataQuality(status=status, missing_fields=missing, conflicts=conflicts)


def normalize_openfoodfacts_product(
    barcode: str,
    raw_payload: dict[str, Any],
    fetched_at: datetime,
) -> NormalizedProductDocument:
    """Normalize an Open Food Facts payload into our internal MongoDB document schema."""
    product = raw_payload.get("product")
    if not isinstance(product, dict):
        product = {}

    name = _clean_str(product.get("product_name")) or _clean_str(product.get("product_name_en"))
    raw_brands = _clean_str(product.get("brands"))
    brand = raw_brands.split(",")[0].strip() if raw_brands else None
    brand = brand or None

    categories = _extract_categories(product)
    image_url = _clean_str(product.get("image_front_url")) or _clean_str(product.get("image_url"))
    ingredients = _normalize_ingredients(product)
    nutrition, original_nutrition, conflicts = _normalize_nutrition(product)
    allergens = _normalize_allergens(product)

    detail = ProductDetail(
        barcode=barcode,
        name=name,
        brand=brand,
        categories=categories,
        image_url=image_url,
        ingredients=ingredients,
        nutrition=nutrition,
        allergens=allergens,
    )

    data_quality = _assess_data_quality(detail, conflicts)
    product_code = str(raw_payload.get("code") or product.get("code") or barcode)
    last_modified = _parse_unix_timestamp(product.get("last_modified_t"))

    provenance = ProductProvenance(
        name="open_food_facts",
        product_code=product_code,
        fetched_at=fetched_at,
        last_modified=last_modified,
        verification_status="source_record",
    )

    return NormalizedProductDocument(
        id=barcode,
        product=detail,
        original_nutrition=original_nutrition,
        source=provenance,
        data_quality=data_quality,
        schema_version=SCHEMA_VERSION,
    )
