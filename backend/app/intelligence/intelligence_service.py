"""Deterministic intelligence orchestrator combining all domain engines."""

from app.intelligence.allergen_service import analyze_allergens
from app.intelligence.data_quality import assess_data_quality
from app.intelligence.ingredient_matcher import analyze_ingredients
from app.intelligence.nutrition_service import analyze_nutrition
from app.intelligence.processing_service import classify_processing
from app.intelligence.rule_versions import ASSESSMENT_RULE_VERSION, get_rule_versions
from app.schemas.analysis import (
    AnalysisAllergensSection,
    AnalysisDataQualitySection,
    AnalysisIngredientsSection,
    AnalysisNutritionSection,
    AnalysisProcessingSection,
    AssessmentSummary,
    ContractNutritionFinding,
    ProductAnalysisResponse,
    RuleVersionsSchema,
)
from app.schemas.product import NormalizedProductDocument, ProductDetail


def run_product_analysis(
    product_or_doc: NormalizedProductDocument | ProductDetail,
) -> ProductAnalysisResponse:
    """Run deterministic intelligence pipeline on a normalized product.

    Pipeline:
      normalized product -> data quality -> nutrition / ingredients / allergens / processing -> assessment (not_scored)
    """
    product = (
        product_or_doc.product
        if isinstance(product_or_doc, NormalizedProductDocument)
        else product_or_doc
    )

    data_quality = assess_data_quality(product)
    nutrition_res = analyze_nutrition(product.nutrition, categories=product.categories)
    ingredients_res = analyze_ingredients(product.ingredients.source_text)
    allergens_res = analyze_allergens(product, ingredient_analysis=ingredients_res)
    processing_res = classify_processing(product, ingredient_analysis=ingredients_res)

    versions = get_rule_versions()

    return ProductAnalysisResponse(
        rule_versions=RuleVersionsSchema(**versions),
        nutrition=AnalysisNutritionSection(
            findings=[
                ContractNutritionFinding(
                    field=f.field,
                    value=f.value,
                    unit=f.unit,
                    basis=f.basis,
                    status=f.status,
                    threshold=f.threshold,
                    explanation=f.explanation,
                )
                for f in nutrition_res.findings
            ]
        ),
        ingredients=AnalysisIngredientsSection(
            parser_confidence=ingredients_res.parser_confidence,
            unmatched_terms=ingredients_res.unmatched_terms,
        ),
        allergens=AnalysisAllergensSection(findings=allergens_res.findings),
        processing=AnalysisProcessingSection(
            classification=processing_res.classification,
            evidence=processing_res.evidence,
        ),
        data_quality=AnalysisDataQualitySection(
            status=data_quality.status,
            missing_fields=data_quality.missing_fields,
        ),
        assessment=AssessmentSummary(
            score=None,
            status="not_scored",
            rule_version=ASSESSMENT_RULE_VERSION,
        ),
        personalization=None,
    )
