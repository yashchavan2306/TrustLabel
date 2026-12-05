from app.intelligence.data_quality import assess_data_quality
from app.intelligence.nutrition_rules import NutrientThreshold
from app.intelligence.nutrition_service import analyze_nutrition
from app.intelligence.rule_versions import NUTRITION_RULE_VERSION, get_rule_versions
from app.schemas.product import (
    ProductAllergens,
    ProductDetail,
    ProductIngredients,
    ProductNutrition,
)


def test_rule_versions_exposes_all_engines():
    versions = get_rule_versions()
    assert versions == {
        "nutrition": "1.0",
        "ingredients": "1.0",
        "allergens": "1.0",
        "processing": "1.0",
    }


def test_data_quality_complete_partial_and_poor():
    complete = ProductDetail(
        barcode="3017620422003",
        name="Full Product",
        brand="Brand",
        image_url="https://example.com/img.jpg",
        ingredients=ProductIngredients(source_text="Oats, sugar", normalized=[]),
        nutrition=ProductNutrition(
            basis="100g",
            energy_kcal=380.0,
            sugars_g=12.0,
            fat_g=6.0,
            saturated_fat_g=1.5,
            protein_g=10.0,
            salt_g=0.8,
        ),
        allergens=ProductAllergens(declared=["en:gluten"], traces=[], unknown=False),
    )
    dq_complete = assess_data_quality(complete)
    assert dq_complete.status == "complete"
    assert dq_complete.ingredients_available is True
    assert dq_complete.nutrition_available is True
    assert dq_complete.allergens_available is True
    assert dq_complete.image_available is True

    poor = ProductDetail(
        barcode="96385074",
        name=None,
        ingredients=ProductIngredients(source_text=None, normalized=[]),
        nutrition=ProductNutrition(basis=None),
        allergens=ProductAllergens(declared=[], traces=[], unknown=True),
    )
    dq_poor = assess_data_quality(poor)
    assert dq_poor.status == "poor"
    assert "name" in dq_poor.missing_fields
    assert "nutrition.basis" in dq_poor.missing_fields
    assert "allergens" in dq_poor.missing_fields


def test_nutrition_threshold_boundaries_and_explanations():
    custom_thresholds = (
        NutrientThreshold(
            field="sugars_g",
            unit="g",
            basis="100g",
            value=10.0,
            comparator="gt",
            source="Test Reference",
            jurisdiction="IN",
            category="general",
            version="1.0",
            is_placeholder=False,
        ),
    )
    # Exactly at threshold (10.0) -> within_threshold
    at_boundary = analyze_nutrition(
        ProductNutrition(basis="100g", sugars_g=10.0),
        thresholds=custom_thresholds,
    )
    sugars_at = next(f for f in at_boundary.findings if f.field == "sugars_g")
    assert sugars_at.status == "within_threshold"
    assert "within the configured threshold" in sugars_at.explanation

    # Just above threshold (10.1) -> above_threshold
    above = analyze_nutrition(
        ProductNutrition(basis="100g", sugars_g=10.1),
        thresholds=custom_thresholds,
    )
    sugars_above = next(f for f in above.findings if f.field == "sugars_g")
    assert sugars_above.status == "above_threshold"
    assert sugars_above.threshold is not None
    assert sugars_above.threshold.value == 10.0
    assert "above the configured threshold" in sugars_above.explanation


def test_nutrition_never_compares_serving_with_100g_and_keeps_missing_null():
    result = analyze_nutrition(
        ProductNutrition(basis="serving", sugars_g=15.0, sodium_mg=400.0)
    )
    assert result.rule_version == NUTRITION_RULE_VERSION

    sugars = next(f for f in result.findings if f.field == "sugars_g")
    assert sugars.status == "not_available"
    assert sugars.threshold is None
    assert "per serving" in sugars.explanation

    fat = next(f for f in result.findings if f.field == "fat_g")
    assert fat.value is None
    assert fat.status == "not_available"
    assert any("fat_g" in w for w in result.missing_value_warnings)

    # Sodium -> salt documented formula must appear when salt_g is absent
    assert any("salt (g) = sodium (g) x 2.5" in note for note in result.conversions_applied)
    # Never infer added sugar
    assert all(f.field != "added_sugars_g" for f in result.findings)
