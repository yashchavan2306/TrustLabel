import csv
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.core.exceptions import AppException
from app.schemas.product import (
    DataQualityInfo,
    ProductAllergens,
    ProductDetail,
    ProductIngredients,
    ProductLookupResponse,
    ProductNutrition,
    ProductSourceInfo,
)
from scripts.coverage_experiment import (
    SampleInputRow,
    load_input_csv,
    render_markdown_summary,
    run_coverage_experiment,
    write_results_csv,
)


def _sample_response(
    barcode: str,
    *,
    name: str = "Sample Product",
    ingredients_text: str | None = "Oats, sugar",
    sugars_g: float | None = 10.0,
    allergen_unknown: bool = False,
    image_url: str | None = "https://example.com/img.jpg",
    days_old: int = 10,
) -> ProductLookupResponse:
    now = datetime.now(timezone.utc)
    return ProductLookupResponse(
        status="found",
        freshness_warning=None,
        product=ProductDetail(
            barcode=barcode,
            name=name,
            brand="BrandA",
            categories=["Snacks"],
            image_url=image_url,
            ingredients=ProductIngredients(source_text=ingredients_text, normalized=[]),
            nutrition=ProductNutrition(
                basis="100g" if sugars_g is not None else None,
                sugars_g=sugars_g,
            ),
            allergens=ProductAllergens(
                declared=[] if allergen_unknown else ["en:gluten"],
                traces=[],
                unknown=allergen_unknown,
            ),
        ),
        source=ProductSourceInfo(
            name="open_food_facts",
            fetched_at=now,
            last_modified=now - timedelta(days=days_old),
        ),
        data_quality=DataQualityInfo(status="partial", missing_fields=[]),
    )


def test_load_input_csv_skips_comments_and_parses_sample_file():
    sample_path = Path(__file__).resolve().parents[2] / "scripts" / "sample_barcodes.csv"
    rows = load_input_csv(sample_path)
    assert len(rows) == 4
    assert rows[0].barcode == "8901491101837"
    assert rows[0].category == "PLACEHOLDER_Salty_Snacks"


@pytest.mark.asyncio
async def test_coverage_experiment_outputs_csv_and_category_percentages(tmp_path: Path):
    rows = [
        SampleInputRow(barcode="3017620422003", brand="Brand1", category="Spreads"),
        SampleInputRow(barcode="8901491101837", brand="Brand2", category="Snacks"),
        SampleInputRow(barcode="8901058851236", brand="Brand3", category="Snacks"),
        SampleInputRow(barcode="bad-code", brand="Brand4", category="Snacks"),
    ]

    mock_service = MagicMock()

    async def fake_get_product(barcode: str) -> ProductLookupResponse:
        if barcode == "3017620422003":
            return _sample_response(barcode, days_old=12)
        if barcode == "8901491101837":
            return _sample_response(
                barcode,
                ingredients_text=None,
                sugars_g=None,
                allergen_unknown=True,
                image_url=None,
                days_old=20,
            )
        if barcode == "8901058851236":
            raise AppException(code="product_not_found", message="Not found", status_code=404)
        raise AppException(code="invalid_barcode", message="Bad", status_code=422)

    mock_service.get_product = AsyncMock(side_effect=fake_get_product)

    results = await run_coverage_experiment(rows, mock_service, delay_seconds=0.0)
    assert len(results) == 4
    assert results[0].found is True
    assert results[0].has_ingredients is True
    assert results[0].has_usable_nutrition is True
    assert results[0].has_allergen_info is True
    assert results[0].has_image is True
    assert results[0].source_age_days is not None

    assert results[1].found is True
    assert results[1].has_ingredients is False
    assert results[1].has_usable_nutrition is False
    assert results[1].has_allergen_info is False
    assert results[1].has_image is False

    assert results[2].found is False
    assert results[2].lookup_status == "product_not_found"
    assert results[3].found is False
    assert results[3].lookup_status == "invalid_barcode"

    out_csv = tmp_path / "out.csv"
    write_results_csv(results, out_csv)
    with out_csv.open("r", encoding="utf-8") as fh:
        written = list(csv.DictReader(fh))
    assert len(written) == 4
    assert written[0]["found"] == "True"
    assert written[2]["found"] == "False"

    md = render_markdown_summary(
        results,
        generated_at=datetime(2026, 12, 5, 12, 0, 0, tzinfo=timezone.utc),
        user_agent="FoodIntelligence/1.0 (contact@example.com)",
    )
    assert "| Snacks | 3 | 1 (33.3%) |" in md
    assert "| Spreads | 1 | 1 (100.0%) |" in md
