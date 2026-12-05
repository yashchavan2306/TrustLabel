"""Pydantic schemas for the barcode scanner endpoint."""

from typing import Any

from pydantic import BaseModel, Field

from app.schemas.product import ProductLookupResponse


class ScanRequest(BaseModel):
    """Contract request body for POST /api/v1/scanner/scan."""

    barcode: str = Field(..., description="Retail GS1 barcode (EAN-8, UPC-A, EAN-13, GTIN-14)")


class ScanResponse(ProductLookupResponse):
    """Contract response for POST /api/v1/scanner/scan.

    Intelligence analysis engines are implemented in the next phase; until then,
    `analysis` stays explicitly null rather than returning fabricated results.
    """

    analysis: dict[str, Any] | None = None
