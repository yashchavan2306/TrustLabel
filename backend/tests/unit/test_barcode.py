from datetime import datetime, timezone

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
from app.services.barcode import validate_barcode


@pytest.mark.parametrize(
    "barcode",
    [
        "96385074",        # EAN-8
        "036000291452",    # UPC-A
        "3017620422003",   # EAN-13 (Nutella)
        "8901491101837",   # EAN-13 (Indian packaged product)
        "10012345678902",  # GTIN-14
    ],
)
def test_validate_barcode_accepts_valid_gs1_barcodes(barcode: str):
    assert validate_barcode(barcode) == barcode


@pytest.mark.parametrize(
    "bad_barcode,expected_reason",
    [
        ("", "empty"),
        ("abc12345", "non_digit_characters"),
        ("30176204-2003", "non_digit_characters"),
        (" 3017620422003", "non_digit_characters"),
        ("1234567", "invalid_length"),
        ("123456789", "invalid_length"),
        ("12345678901", "invalid_length"),
        ("123456789012345", "invalid_length"),
        ("3017620422004", "invalid_checksum"),  # bad EAN-13 check digit
        ("036000291459", "invalid_checksum"),   # bad UPC-A check digit
        ("96385075", "invalid_checksum"),       # bad EAN-8 check digit
        ("10012345678909", "invalid_checksum"), # bad GTIN-14 check digit
    ],
)
def test_validate_barcode_rejects_invalid_inputs(bad_barcode: str, expected_reason: str):
    with pytest.raises(AppException) as exc_info:
        validate_barcode(bad_barcode)

    assert exc_info.value.code == "invalid_barcode"
    assert exc_info.value.status_code == 422
    assert exc_info.value.details["reason"] == expected_reason


def test_product_lookup_schema_preserves_null_for_missing_values():
    response = ProductLookupResponse(
        status="found",
        freshness_warning=None,
        product=ProductDetail(
            barcode="3017620422003",
            name=None,
            brand=None,
            categories=[],
            image_url=None,
            ingredients=ProductIngredients(source_text=None, normalized=[]),
            nutrition=ProductNutrition(basis=None),
            allergens=ProductAllergens(declared=[], traces=[], unknown=True),
        ),
        source=ProductSourceInfo(
            name="open_food_facts",
            fetched_at=datetime.now(timezone.utc),
            last_modified=None,
        ),
        data_quality=DataQualityInfo(status="poor", missing_fields=["name", "nutrition"]),
    )

    dumped = response.model_dump()
    assert dumped["product"]["nutrition"]["sugars_g"] is None
    assert dumped["product"]["nutrition"]["basis"] is None
    assert dumped["product"]["allergens"]["unknown"] is True
