"""Swappable OCR service returning draft text + per-field confidences for audit.

OCR is strictly an assistive suggestion and is NEVER treated as verified product data
without explicit human reviewer approval.
"""

import re
from dataclasses import dataclass, field
from typing import Any, Protocol


@dataclass(frozen=True)
class OCRRawResult:
    extracted_text: str
    confidence: float
    field_confidences: dict[str, float] = field(default_factory=dict)
    parsed_fields: dict[str, Any] = field(default_factory=dict)


class OCRProvider(Protocol):
    """Swappable OCR backend interface."""

    async def extract_text(self, image_bytes: bytes, content_type: str) -> OCRRawResult: ...


def parse_ocr_text_fields(raw_text: str) -> tuple[dict[str, Any], dict[str, float]]:
    """Extract simple draft label clues from raw OCR text for manual review."""
    parsed: dict[str, Any] = {}
    field_conf: dict[str, float] = {}

    if not raw_text.strip():
        return parsed, field_conf

    ing_match = re.search(
        r"ingredients?\s*[:\-]\s*(.+?)(?:\n\s*(?:nutrition|allergen|contains)|$)",
        raw_text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if ing_match:
        cleaned = re.sub(r"\s+", " ", ing_match.group(1)).strip()
        if cleaned:
            parsed["ingredients_text"] = cleaned
            field_conf["ingredients_text"] = 0.75

    return parsed, field_conf


class DefaultStubOCRProvider:
    """Fallback non-network OCR provider returning an empty low-confidence suggestion."""

    async def extract_text(self, image_bytes: bytes, content_type: str) -> OCRRawResult:
        return OCRRawResult(
            extracted_text="",
            confidence=0.0,
            field_confidences={},
            parsed_fields={},
        )
