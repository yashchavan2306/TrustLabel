"""Contract Pydantic schemas for product intelligence analysis responses."""

from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.allergen_service import AllergenFinding
from app.intelligence.nutrition_service import ThresholdInfo
from app.intelligence.personalization_service import PersonalizationResult
from app.intelligence.processing_service import ProcessingClassification


class RuleVersionsSchema(BaseModel):
    nutrition: str
    ingredients: str
    allergens: str
    processing: str


class ContractNutritionFinding(BaseModel):
    field: str
    value: float | None = None
    unit: str
    basis: Literal["100g", "100ml", "serving"] | None = None
    status: Literal["above_threshold", "within_threshold", "not_available"]
    threshold: ThresholdInfo | None = None
    explanation: str


class AnalysisNutritionSection(BaseModel):
    findings: list[ContractNutritionFinding] = Field(default_factory=list)


class AnalysisIngredientsSection(BaseModel):
    parser_confidence: float
    unmatched_terms: list[str] = Field(default_factory=list)


class AnalysisAllergensSection(BaseModel):
    findings: list[AllergenFinding] = Field(default_factory=list)


class AnalysisProcessingSection(BaseModel):
    classification: ProcessingClassification
    evidence: list[str] = Field(default_factory=list)


class AnalysisDataQualitySection(BaseModel):
    status: Literal["complete", "partial", "poor"]
    missing_fields: list[str] = Field(default_factory=list)


class AssessmentSummary(BaseModel):
    score: float | None = None
    status: Literal["not_scored"] = "not_scored"
    rule_version: str


class ProductAnalysisResponse(BaseModel):
    """Contract response for GET /api/v1/products/{barcode}/analysis and POST /scanner/scan.analysis."""

    rule_versions: RuleVersionsSchema
    nutrition: AnalysisNutritionSection
    ingredients: AnalysisIngredientsSection
    allergens: AnalysisAllergensSection
    processing: AnalysisProcessingSection
    data_quality: AnalysisDataQualitySection
    assessment: AssessmentSummary
    personalization: PersonalizationResult | None = None
