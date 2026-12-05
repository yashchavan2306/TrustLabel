"""Pydantic schemas for the barcode scanner endpoint."""

from pydantic import BaseModel, Field

from app.schemas.analysis import ProductAnalysisResponse
from app.schemas.product import ProductLookupResponse


class ScanRequest(BaseModel):
    """Contract request body for POST /api/v1/scanner/scan."""

    barcode: str = Field(..., description="Retail GS1 barcode (EAN-8, UPC-A, EAN-13, GTIN-14)")


class ScanResponse(ProductLookupResponse):
    """Contract response for POST /api/v1/scanner/scan."""

    analysis: ProductAnalysisResponse | None = None
