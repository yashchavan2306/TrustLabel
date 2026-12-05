from app.intelligence.allergen_service import analyze_allergens
from app.intelligence.ingredient_matcher import analyze_ingredients
from app.intelligence.rule_versions import ALLERGENS_RULE_VERSION
from app.schemas.product import ProductAllergens, ProductDetail, ProductIngredients


def _find(result, allergen_name: str):
    return next(f for f in result.findings if f.allergen == allergen_name)


def test_allergen_contains_when_declared_and_in_ingredients():
    text = "Skimmed milk powder, Sugar"
    product = ProductDetail(
        barcode="3017620422003",
        name="Milk Snack",
        ingredients=ProductIngredients(source_text=text, normalized=[]),
        allergens=ProductAllergens(declared=["en:milk"], traces=[], unknown=False),
    )
    ing_res = analyze_ingredients(text)
    res = analyze_allergens(product, ing_res)

    assert res.rule_version == ALLERGENS_RULE_VERSION
    milk = _find(res, "milk")
    assert milk.state == "contains"
    assert any("en:milk" in e for e in milk.evidence)
    assert any("Skimmed milk powder" in e or "milk" in e.lower() for e in milk.evidence)


def test_allergen_never_missed_when_declared_milk_but_no_milk_ingredient_is_conflicting():
    text = "Sugar, Cocoa butter, Palm oil"
    product = ProductDetail(
        barcode="3017620422003",
        name="Dark Spread",
        ingredients=ProductIngredients(source_text=text, normalized=[]),
        allergens=ProductAllergens(declared=["en:milk"], traces=[], unknown=False),
    )
    res = analyze_allergens(product, analyze_ingredients(text))
    milk = _find(res, "milk")
    assert milk.state == "conflicting"
    assert any("en:milk" in e for e in milk.evidence)
    assert any("does not list" in e for e in milk.evidence)


def test_missed_allergen_is_worst_failure_whey_in_ingredients_without_declaration_is_conflicting():
    text = "Sugar, Vegetable fat, Whey powder, Salt"
    product = ProductDetail(
        barcode="8901491101837",
        name="Wafer",
        ingredients=ProductIngredients(source_text=text, normalized=[]),
        allergens=ProductAllergens(declared=[], traces=[], unknown=False),
    )
    res = analyze_allergens(product, analyze_ingredients(text))
    milk = _find(res, "milk")
    assert milk.state == "conflicting"
    assert any("whey" in e.lower() for e in milk.evidence)


def test_missed_allergen_is_worst_failure_whey_with_missing_declaration_also_flagged_conflicting():
    text = "Wheat flour, Whey solids, Salt"
    product = ProductDetail(
        barcode="8901491101837",
        name="Biscuit",
        ingredients=ProductIngredients(source_text=text, normalized=[]),
        allergens=ProductAllergens(declared=[], traces=[], unknown=True),
    )
    res = analyze_allergens(product, analyze_ingredients(text))
    milk = _find(res, "milk")
    assert milk.state == "conflicting"
    assert any("whey" in e.lower() for e in milk.evidence)


def test_allergen_may_contain_when_traces_only():
    text = "Whole grain oats, Sugar"
    product = ProductDetail(
        barcode="8901491101837",
        name="Oats Bar",
        ingredients=ProductIngredients(source_text=text, normalized=[]),
        allergens=ProductAllergens(declared=[], traces=["en:peanuts"], unknown=False),
    )
    res = analyze_allergens(product, analyze_ingredients(text))
    peanuts = _find(res, "peanuts")
    assert peanuts.state == "may_contain"
    assert any("en:peanuts" in e for e in peanuts.evidence)


def test_allergen_not_declared_only_when_both_declarations_and_ingredients_known():
    text = "Whole grain oats, Sugar, Salt"
    product = ProductDetail(
        barcode="8901491101837",
        name="Plain Oat Bar",
        ingredients=ProductIngredients(source_text=text, normalized=[]),
        allergens=ProductAllergens(declared=[], traces=[], unknown=False),
    )
    res = analyze_allergens(product, analyze_ingredients(text))
    peanuts = _find(res, "peanuts")
    milk = _find(res, "milk")
    assert peanuts.state == "not_declared"
    assert milk.state == "not_declared"


def test_allergen_missing_data_is_always_unknown_never_not_declared():
    product = ProductDetail(
        barcode="96385074",
        name="Mystery Product",
        ingredients=ProductIngredients(source_text=None, normalized=[]),
        allergens=ProductAllergens(declared=[], traces=[], unknown=True),
    )
    res = analyze_allergens(product, ingredient_analysis=None)
    assert all(f.state == "unknown" for f in res.findings)
    assert all("cannot treat missing data as absent" in " ".join(f.evidence) for f in res.findings)
