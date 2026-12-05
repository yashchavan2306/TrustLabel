"""Pydantic schemas for product search, comparison, and alternatives endpoints."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.intelligence.allergen_service import AllergenFinding


class ProductSearchItem(BaseModel):
    barcode: str
    name: str | None = None
    brand: str | None = None
    image_url: str | None = None


class ProductSearchResponse(BaseModel):
    items: list[ProductSearchItem] = Field(default_factory=list)
    page: int
    page_size: int
    total: int


class CompareProductsRequest(BaseModel):
    barcodes: list[str] = Field(..., min_length=2, max_length=5)

    @field_validator("barcodes")
    @classmethod
    def check_unique_barcodes(cls, values: list[str]) -> list[str]:
        if len(set(values)) != len(values):
            raise ValueError("Duplicate barcodes are not allowed in compare requests.")
        return values


class CompareMetricRow(BaseModel):
    metric: str
    label: str
    unit: str
    values: dict[str, float | None]


class ProductAllergenSummary(BaseModel):
    barcode: str
    name: str | None = None
    unknown: bool
    declared: list[str] = Field(default_factory=list)
    traces: list[str] = Field(default_factory=list)
    findings: list[AllergenFinding] = Field(default_factory=list)


class ProductIngredientSummary(BaseModel):
    barcode: str
    name: str | None = None
    parser_confidence: float
    matched_count: int
    unmatched_terms: list[str] = Field(default_factory=list)


class CompareProductsResponse(BaseModel):
    comparable: bool
    reason: str | None = None
    basis: Literal["100g", "100ml", "serving"] | None = None
    rows: list[CompareMetricRow] = Field(default_factory=list)
    differences: list[str] = Field(default_factory=list)
    allergen_findings: list[ProductAllergenSummary] = Field(default_factory=list)
    ingredient_summary: list[ProductIngredientSummary] = Field(default_factory=list)


class AlternativeProductSummary(BaseModel):
    barcode: str
    name: str | None = None
    brand: str | None = None
    categories: list[str] = Field(default_factory=list)
    image_url: str | None = None


class AlternativeItem(BaseModel):
    product: AlternativeProductSummary
    reason: str


class ProductAlternativesResponse(BaseModel):
    items: list[AlternativeItem] = Field(default_factory=list)
