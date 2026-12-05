"""Barcode validation for GS1 retail barcodes (EAN-8, UPC-A, EAN-13, GTIN-14)."""

from app.core.exceptions import AppException

VALID_BARCODE_LENGTHS = frozenset({8, 12, 13, 14})


def compute_gs1_check_digit(payload_digits: str) -> int:
    """Calculate the GS1 Modulo-10 check digit for the leading payload digits."""
    total = 0
    for idx, ch in enumerate(reversed(payload_digits)):
        weight = 3 if idx % 2 == 0 else 1
        total += int(ch) * weight
    return (10 - (total % 10)) % 10


def validate_barcode(raw_barcode: str) -> str:
    """Validate digits-only length (8, 12, 13, 14) and GS1 check digit.

    Must run before any database lookup or external API call.
    """
    if not isinstance(raw_barcode, str) or not raw_barcode:
        raise AppException(
            code="invalid_barcode",
            message="Barcode must be a non-empty numeric string.",
            status_code=422,
            details={"reason": "empty"},
        )

    if not raw_barcode.isascii() or not raw_barcode.isdigit():
        raise AppException(
            code="invalid_barcode",
            message="Barcode must contain digits only.",
            status_code=422,
            details={"reason": "non_digit_characters"},
        )

    if len(raw_barcode) not in VALID_BARCODE_LENGTHS:
        raise AppException(
            code="invalid_barcode",
            message="Barcode length must be 8 (EAN-8), 12 (UPC-A), 13 (EAN-13), or 14 (GTIN-14) digits.",
            status_code=422,
            details={"reason": "invalid_length", "length": len(raw_barcode)},
        )

    expected_check_digit = compute_gs1_check_digit(raw_barcode[:-1])
    actual_check_digit = int(raw_barcode[-1])
    if actual_check_digit != expected_check_digit:
        raise AppException(
            code="invalid_barcode",
            message="Barcode check digit is invalid.",
            status_code=422,
            details={"reason": "invalid_checksum"},
        )

    return raw_barcode
