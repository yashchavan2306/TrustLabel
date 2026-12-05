"""Evidence-based NOVA-style processing classification engine.

Never classifies based on ingredient count alone. Returns `insufficient_evidence`
whenever ingredient text is missing, parsing confidence is too low, or unrecognized
terms prevent ruling out industrial formulation markers.
"""

import re
from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.ingredient_matcher import IngredientAnalysisResult
from app.intelligence.rule_versions import PROCESSING_RULE_VERSION
from app.schemas.product import ProductDetail

ProcessingClassification = Literal[
    "unprocessed_or_minimally_processed",
    "processed_culinary_ingredients",
    "processed",
    "ultra_processed",
    "insufficient_evidence",
]

ULTRA_PROCESSED_FUNCTIONS = frozenset(
    {
        "Emulsifier",
        "Flavour enhancer",
        "Colour",
        "Thickener / Stabilizer",
        "Thickener / Gelling agent",
        "Thickener",
        "Stabilizer",
        "Gelling agent",
        "Humectant",
    }
)

ULTRA_PROCESSED_TEXT_MARKERS: tuple[tuple[str, str], ...] = (
    ("vanillin", "Contains synthetic/isolated flavoring 'vanillin'"),
    ("maltodextrin", "Contains industrial starch derivative 'maltodextrin'"),
    ("modified starch", "Contains chemically/physically 'modified starch'"),
    ("hydrogenated", "Contains 'hydrogenated' fat/oil"),
    ("interesterified", "Contains 'interesterified' fat/oil"),
    ("high fructose corn syrup", "Contains 'high fructose corn syrup'"),
    ("invert sugar", "Contains industrial 'invert sugar'"),
    ("protein isolate", "Contains isolated protein fraction ('protein isolate')"),
    ("artificial flavour", "Contains 'artificial flavour'"),
    ("artificial flavor", "Contains 'artificial flavor'"),
    ("nature identical", "Contains 'nature identical' flavouring"),
    ("flavouring substance", "Contains added 'flavouring substance'"),
    ("flavoring substance", "Contains added 'flavoring substance'"),
)

CULINARY_FUNCTIONS = frozenset(
    {
        "Seasoning",
        "Fat / Oil",
        "Sweetener",
        "Acidity regulator",
        "Preservative",
        "Raising agent",
    }
)


class ProcessingAnalysisResult(BaseModel):
    rule_version: str = PROCESSING_RULE_VERSION
    classification: ProcessingClassification
    evidence: list[str] = Field(default_factory=list)


def classify_processing(
    product: ProductDetail,
    ingredient_analysis: IngredientAnalysisResult,
) -> ProcessingAnalysisResult:
    """Classify food processing level strictly from ingredient and additive evidence."""
    source_text = product.ingredients.source_text
    if not source_text or not source_text.strip():
        return ProcessingAnalysisResult(
            classification="insufficient_evidence",
            evidence=[
                "Ingredients text is unavailable; processing level cannot be determined without ingredient evidence."
            ],
        )

    ultra_evidence: list[str] = []

    for item in ingredient_analysis.matched_ingredients:
        if item.match_status != "reference_match":
            continue
        # Non-culinary additive sweeteners (INS/E-coded like Aspartame 951, Acesulfame K 950)
        if item.function == "Sweetener" and item.ins_code is not None:
            ultra_evidence.append(
                f"Contains non-nutritive/industrial sweetener '{item.name}' (INS {item.ins_code})"
            )
        elif item.function in ULTRA_PROCESSED_FUNCTIONS:
            code_part = f" (INS {item.ins_code})" if item.ins_code else ""
            ultra_evidence.append(
                f"Contains cosmetic/industrial additive '{item.name}'{code_part} with function '{item.function}'"
            )

    lowered_text = source_text.lower()
    for marker, reason in ULTRA_PROCESSED_TEXT_MARKERS:
        if re.search(rf"\b{re.escape(marker)}\b", lowered_text):
            ultra_evidence.append(reason)

    if ultra_evidence:
        return ProcessingAnalysisResult(
            classification="ultra_processed",
            evidence=ultra_evidence,
        )

    if ingredient_analysis.parser_confidence < 0.5 or ingredient_analysis.unparsed_text:
        return ProcessingAnalysisResult(
            classification="insufficient_evidence",
            evidence=[
                "Ingredient parsing confidence is below threshold or contains unparsed brackets; classification withheld."
            ],
        )

    if ingredient_analysis.unmatched_terms:
        return ProcessingAnalysisResult(
            classification="insufficient_evidence",
            evidence=[
                f"Unrecognized ingredient terms ({', '.join(ingredient_analysis.unmatched_terms)}) prevent confirming absence of industrial additives."
            ],
        )

    matched = ingredient_analysis.matched_ingredients
    if not matched:
        return ProcessingAnalysisResult(
            classification="insufficient_evidence",
            evidence=["No parsed ingredients available for processing classification."],
        )

    culinary_items = [m for m in matched if m.function in CULINARY_FUNCTIONS]
    base_items = [m for m in matched if m.function not in CULINARY_FUNCTIONS]

    if base_items and culinary_items:
        culinary_names = ", ".join(m.name for m in culinary_items)
        return ProcessingAnalysisResult(
            classification="processed",
            evidence=[
                f"Combines base food ingredient(s) with culinary processing additions ({culinary_names}) and no detected ultra-processed additives."
            ],
        )

    if culinary_items and not base_items:
        return ProcessingAnalysisResult(
            classification="processed_culinary_ingredients",
            evidence=[
                f"Consists solely of culinary ingredients ({', '.join(m.name for m in culinary_items)})."
            ],
        )

    if len(base_items) == 1 and not culinary_items:
        return ProcessingAnalysisResult(
            classification="unprocessed_or_minimally_processed",
            evidence=[
                f"Single whole/minimally processed ingredient identified: '{base_items[0].name}'."
            ],
        )

    return ProcessingAnalysisResult(
        classification="insufficient_evidence",
        evidence=["Available ingredient evidence does not unambiguously distinguish processing level."],
    )
