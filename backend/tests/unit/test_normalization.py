import json
from datetime import datetime, timezone
from pathlib import Path

from app.services.normalization_service import normalize_openfoodfacts_product, split_ingredient_text

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"
NOW = datetime(2026, 12, 5, 12, 0, 0, tzinfo=timezone.utc)


def _load_fixture(name: str) -> dict:
    return json.loads((FIXTURES_DIR / name).read_text(encoding="utf-8"))


def test_normalize_full_product_fixture():
    raw = _load_fixture("off_full_product.json")
    doc = normalize_openfoodfacts_product("3017620422003", raw, NOW)

    assert doc.id == "3017620422003"
    assert doc.schema_version == "1.0"
    assert doc.source.verification_status == "source_record"
    assert doc.source.fetched_at == NOW
    assert doc.source.last_modified == datetime.fromtimestamp(1700000000, tz=timezone.utc)

    p = doc.product
    assert p.name == "Nutella"
    assert p.brand == "Ferrero"
    assert p.nutrition.basis == "100g"
    assert p.nutrition.energy_kcal == 539.0
    assert p.nutrition.sugars_g == 56.3
    assert p.nutrition.fibre_g == 3.4
    # OFF sodium_100g=0.0428g -> 42.8mg, kept distinct from salt_g=0.107
    assert p.nutrition.sodium_mg == 42.8
    assert p.nutrition.salt_g == 0.107

    assert p.allergens.declared == ["en:milk", "en:nuts", "en:soybeans"]
    assert p.allergens.unknown is False
    assert doc.data_quality.status == "complete"
    assert doc.data_quality.missing_fields == []


def test_normalize_partial_product_converts_kj_and_keeps_missing_null():
    raw = _load_fixture("off_partial_product.json")
    doc = normalize_openfoodfacts_product("8901491101837", raw, NOW)

    p = doc.product
    assert p.nutrition.basis == "100g"
    # 2200 kJ / 4.184 = 525.81 kcal
    assert p.nutrition.energy_kcal == 525.81
    # Missing sugars, fibre, sodium MUST stay None (null), never 0 or inferred from salt
    assert p.nutrition.sugars_g is None
    assert p.nutrition.fibre_g is None
    assert p.nutrition.sodium_mg is None
    assert p.nutrition.salt_g == 1.6

    # Nested parentheses in ingredients must not be broken by naive comma split
    ingredient_names = [i.name for i in p.ingredients.normalized]
    assert "Edible Vegetable Oil (Palmolein)" in ingredient_names
    assert "Spices & Condiments (Chili, Turmeric)" in ingredient_names

    # Empty allergens_tags without allergens-completed must remain unknown=True
    assert p.allergens.unknown is True
    assert p.allergens.traces == ["en:milk"]
    assert doc.data_quality.status == "partial"
    assert "nutrition.sugars_g" in doc.data_quality.missing_fields
    assert "nutrition.sodium_mg" in doc.data_quality.missing_fields
    assert "allergens" in doc.data_quality.missing_fields


def test_normalize_empty_nutrition_keeps_all_nutrients_null_never_zero():
    raw = _load_fixture("off_empty_nutrition.json")
    doc = normalize_openfoodfacts_product("96385074", raw, NOW)

    n = doc.product.nutrition
    assert n.basis is None
    assert n.energy_kcal is None
    assert n.carbohydrates_g is None
    assert n.sugars_g is None
    assert n.fat_g is None
    assert n.saturated_fat_g is None
    assert n.protein_g is None
    assert n.fibre_g is None
    assert n.sodium_mg is None
    assert n.salt_g is None
    assert doc.product.allergens.unknown is True
    assert doc.data_quality.status == "poor"


def test_normalize_detects_negative_values_and_sodium_salt_conflicts():
    raw = {
        "code": "96385074",
        "status": 1,
        "product": {
            "product_name": "Conflicting Label",
            "nutrition_data_per": "100g",
            "nutriments": {
                "sugars_100g": -5,
                "sodium_100g": 0.2,  # expects ~0.5g salt
                "salt_100g": 3.0,    # conflicting salt
            },
        },
    }
    doc = normalize_openfoodfacts_product("96385074", raw, NOW)

    assert doc.product.nutrition.sugars_g is None
    assert doc.product.nutrition.sodium_mg == 200.0
    assert doc.product.nutrition.salt_g == 3.0
    conflict_fields = {c.field for c in doc.data_quality.conflicts}
    assert "nutrition.sugars_g" in conflict_fields
    assert "nutrition.sodium_mg/salt_g" in conflict_fields


def test_split_ingredient_text_preserves_nested_groups():
    text = "Wheat flour, Vegetable oils (palm, sunflower (high oleic)), Salt; Yeast"
    parts = split_ingredient_text(text)
    assert parts == [
        "Wheat flour",
        "Vegetable oils (palm, sunflower (high oleic))",
        "Salt",
        "Yeast",
    ]
