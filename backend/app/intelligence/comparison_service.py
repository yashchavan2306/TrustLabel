"""Deterministic product comparability and side-by-side comparison engine."""

from collections.abc import Sequence
from typing import Literal

from app.intelligence.allergen_service import analyze_allergens
from app.intelligence.ingredient_matcher import analyze_ingredients
from app.schemas.comparison import (
    CompareMetricRow,
    CompareProductsResponse,
    ProductAllergenSummary,
    ProductIngredientSummary,
)
from app.schemas.product import ProductDetail

COMPARISON_METRICS: tuple[tuple[str, str, str], ...] = (
    ("energy_kcal", "Energy", "kcal"),
    ("carbohydrates_g", "Carbohydrates", "g"),
    ("sugars_g", "Sugars", "g"),
    ("fat_g", "Total Fat", "g"),
    ("saturated_fat_g", "Saturated Fat", "g"),
    ("protein_g", "Protein", "g"),
    ("fibre_g", "Fibre", "g"),
    ("sodium_mg", "Sodium", "mg"),
    ("salt_g", "Salt", "g"),
)


def check_comparability(
    products: Sequence[ProductDetail],
) -> tuple[bool, str | None, Literal["100g", "100ml", "serving"] | None]:
    """Verify products share a category and identical normalized nutrition basis (100g or 100ml)."""
    category_sets = [
        {c.strip().lower() for c in p.categories if c.strip()}
        for p in products
    ]
    if any(not cats for cats in category_sets):
        return (
            False,
            "One or more products lack category information, so category comparability cannot be confirmed.",
            None,
        )

    common_categories = set.intersection(*category_sets)
    if not common_categories:
        return (
            False,
            "Products do not share a common food category and are not comparable.",
            None,
        )

    bases = {p.nutrition.basis for p in products}
    if None in bases:
        return (
            False,
            "One or more products lack a nutrition measurement basis; values cannot be compared.",
            None,
        )

    if len(bases) > 1:
        basis_list = ", ".join(sorted(str(b) for b in bases))
        return (
            False,
            f"Products report nutrition on incompatible bases ({basis_list}) and cannot be compared without conversion.",
            None,
        )

    shared_basis = next(iter(bases))
    if shared_basis == "serving":
        return (
            False,
            "Products only report per-serving nutrition; serving sizes cannot be compared without 100g/100ml normalization.",
            None,
        )

    return True, None, shared_basis


def compare_products(products: Sequence[ProductDetail]) -> CompareProductsResponse:
    """Compare products transparently on nutrition, keeping allergens and ingredients separate."""
    allergen_summaries: list[ProductAllergenSummary] = []
    ingredient_summaries: list[ProductIngredientSummary] = []

    for product in products:
        ing_res = analyze_ingredients(product.ingredients.source_text)
        alg_res = analyze_allergens(product, ingredient_analysis=ing_res)
        allergen_summaries.append(
            ProductAllergenSummary(
                barcode=product.barcode,
                name=product.name,
                unknown=product.allergens.unknown,
                declared=product.allergens.declared,
                traces=product.allergens.traces,
                findings=[
                    f
                    for f in alg_res.findings
                    if f.state in ("contains", "may_contain", "conflicting")
                ],
            )
        )
        ingredient_summaries.append(
            ProductIngredientSummary(
                barcode=product.barcode,
                name=product.name,
                parser_confidence=ing_res.parser_confidence,
                matched_count=sum(
                    1 for m in ing_res.matched_ingredients if m.match_status == "reference_match"
                ),
                unmatched_terms=ing_res.unmatched_terms,
            )
        )

    comparable, reason, shared_basis = check_comparability(products)
    if not comparable or shared_basis is None:
        return CompareProductsResponse(
            comparable=False,
            reason=reason,
            basis=None,
            rows=[],
            differences=[],
            allergen_findings=allergen_summaries,
            ingredient_summary=ingredient_summaries,
        )

    rows: list[CompareMetricRow] = []
    differences: list[str] = []

    for metric, label, unit in COMPARISON_METRICS:
        values: dict[str, float | None] = {
            p.barcode: getattr(p.nutrition, metric) for p in products
        }
        rows.append(
            CompareMetricRow(
                metric=metric,
                label=label,
                unit=unit,
                values=values,
            )
        )

        missing_barcodes = [b for b, v in values.items() if v is None]
        for mb in missing_barcodes:
            differences.append(
                f"{label} data is missing for product {mb} (kept as null, not zero)."
            )

        present_items = [(b, v) for b, v in values.items() if v is not None]
        if len(present_items) >= 2:
            low_b, low_v = min(present_items, key=lambda item: item[1])
            high_b, high_v = max(present_items, key=lambda item: item[1])
            diff = round(high_v - low_v, 3)
            if diff > 0:
                if len(present_items) == 2:
                    differences.append(
                        f"Product {high_b} has {diff} {unit} higher {label.lower()} per {shared_basis} than Product {low_b}."
                    )
                else:
                    differences.append(
                        f"{label} ranges from {low_v} {unit} ({low_b}) to {high_v} {unit} ({high_b}) per {shared_basis}."
                    )

    return CompareProductsResponse(
        comparable=True,
        reason=None,
        basis=shared_basis,
        rows=rows,
        differences=differences,
        allergen_findings=allergen_summaries,
        ingredient_summary=ingredient_summaries,
    )
