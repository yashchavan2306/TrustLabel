from datetime import datetime, timezone
from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory

from app.intelligence.ingredient_matcher import analyze_ingredients
from app.intelligence.intelligence_service import run_product_analysis
from app.intelligence.processing_service import classify_processing
from app.models import Base
from app.schemas.product import (
    InternalDataQuality,
    NormalizedProductDocument,
    ProductAllergens,
    ProductDetail,
    ProductIngredients,
    ProductNutrition,
    ProductProvenance,
)


def _doc(
    barcode: str,
    name: str | None,
    ingredients_text: str | None,
    allergens_tags: list[str] | None = None,
    allergen_unknown: bool = True,
) -> NormalizedProductDocument:
    return NormalizedProductDocument(
        id=barcode,
        product=ProductDetail(
            barcode=barcode,
            name=name,
            ingredients=ProductIngredients(source_text=ingredients_text, normalized=[]),
            nutrition=ProductNutrition(basis="100g", sugars_g=12.0),
            allergens=ProductAllergens(
                declared=allergens_tags or [],
                traces=[],
                unknown=allergen_unknown,
            ),
        ),
        source=ProductProvenance(
            product_code=barcode,
            fetched_at=datetime(2026, 12, 5, 12, 0, 0, tzinfo=timezone.utc),
            last_modified=None,
        ),
        data_quality=InternalDataQuality(status="partial", missing_fields=[]),
    )


def test_processing_never_classifies_from_ingredient_count_alone():
    # Even a short 2-ingredient list with an industrial emulsifier is ultra_processed
    short_upf = _doc("3017620422003", "Sweet Emulsion", "Sugar, Emulsifier (322)")
    res_upf = classify_processing(short_upf.product, analyze_ingredients("Sugar, Emulsifier (322)"))
    assert res_upf.classification == "ultra_processed"
    assert any("322" in e for e in res_upf.evidence)

    # A 6-ingredient list with unrecognized terms must NOT guess processed/unprocessed
    many_unknown = _doc(
        "3017620422003",
        "Mystery Mix",
        "Foo leaf, Bar root, Baz extract, Qux powder, Quux spice, Corge seed",
    )
    res_unknown = classify_processing(
        many_unknown.product,
        analyze_ingredients(many_unknown.product.ingredients.source_text),
    )
    assert res_unknown.classification == "insufficient_evidence"


def test_processing_identifies_processed_and_minimally_processed():
    processed = _doc("8901491101837", "Salted Oats", "Oats, Salt")
    res_proc = classify_processing(processed.product, analyze_ingredients("Oats, Salt"))
    assert res_proc.classification == "processed"

    minimal = _doc("8901491101837", "Plain Oats", "Oats")
    res_min = classify_processing(minimal.product, analyze_ingredients("Oats"))
    assert res_min.classification == "unprocessed_or_minimally_processed"

    missing = _doc("96385074", "Unknown", None)
    res_missing = classify_processing(missing.product, analyze_ingredients(None))
    assert res_missing.classification == "insufficient_evidence"


def test_orchestrator_returns_contract_analysis_and_not_scored_assessment():
    doc = _doc(
        "3017620422003",
        "Nutella-like",
        "Sugar, Palm Oil, Hazelnuts, Skimmed milk powder, Emulsifier (322)",
        allergens_tags=["en:milk", "en:nuts"],
        allergen_unknown=False,
    )
    analysis = run_product_analysis(doc)

    assert analysis.assessment.score is None
    assert analysis.assessment.status == "not_scored"
    assert analysis.assessment.rule_version == "1.0"
    assert analysis.personalization is None
    assert analysis.rule_versions.model_dump() == {
        "nutrition": "1.0",
        "ingredients": "1.0",
        "allergens": "1.0",
        "processing": "1.0",
    }
    assert analysis.processing.classification == "ultra_processed"


def test_product_assessments_table_and_alembic_head():
    assert "product_assessments" in Base.metadata.tables
    backend_dir = Path(__file__).resolve().parents[2]
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    script = ScriptDirectory.from_config(alembic_cfg)
    assert len(script.get_heads()) == 1
    assert any(rev.revision == "0002_add_product_assessments" for rev in script.walk_revisions())
