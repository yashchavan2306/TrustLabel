"""Deterministic allergen intelligence engine with five explicit states.

Allergen states (kept strictly distinct):
- `contains`: Declared allergen tag and ingredient evidence agree (or declared while ingredients are unavailable).
- `may_contain`: Precautionary traces tag only.
- `not_declared`: Both allergen declarations and ingredient list are known and neither mentions the allergen.
- `unknown`: Insufficient declaration or ingredient evidence (missing data is NEVER `not_declared`).
- `conflicting`: Declared allergen tags and ingredient text disagree.
"""

import re
from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.ingredient_matcher import IngredientAnalysisResult
from app.intelligence.rule_versions import ALLERGENS_RULE_VERSION
from app.schemas.product import ProductDetail

AllergenState = Literal[
    "contains",
    "may_contain",
    "not_declared",
    "unknown",
    "conflicting",
]


@dataclass(frozen=True)
class AllergenSpec:
    canonical_id: str
    tags: tuple[str, ...]
    keywords: tuple[str, ...]
    regex_patterns: tuple[str, ...] = ()


ALLERGEN_TAXONOMY: tuple[AllergenSpec, ...] = (
    AllergenSpec(
        canonical_id="milk",
        tags=("en:milk", "en:dairy", "milk"),
        keywords=(
            "milk",
            "skimmed milk",
            "skim milk",
            "milk powder",
            "milk solids",
            "milk protein",
            "whey",
            "whey powder",
            "casein",
            "caseinate",
            "lactose",
            "buttermilk",
            "butterfat",
            "butter oil",
            "clarified butter",
            "cheese",
            "ghee",
            "paneer",
            "curd",
            "yogurt",
            "yoghurt",
        ),
        regex_patterns=(
            r"(?<!cocoa\s)(?<!cacao\s)(?<!shea\s)(?<!peanut\s)(?<!almond\s)(?<!cashew\s)(?<!coconut\s)\bbutter\b",
            r"(?<!coconut\s)(?<!soy\s)(?<!soya\s)(?<!oat\s)(?<!almond\s)\bcream\b",
        ),
    ),
    AllergenSpec(
        canonical_id="gluten",
        tags=("en:gluten", "en:wheat", "en:barley", "en:rye", "en:oats", "gluten"),
        keywords=(
            "gluten",
            "wheat",
            "wheat flour",
            "whole wheat",
            "whole grain wheat",
            "maida",
            "atta",
            "barley",
            "barley malt",
            "malt extract",
            "rye",
            "semolina",
            "suji",
            "durum",
            "spelt",
        ),
    ),
    AllergenSpec(
        canonical_id="peanuts",
        tags=("en:peanuts", "en:peanut", "peanuts", "peanut"),
        keywords=("peanut", "peanuts", "groundnut", "groundnuts", "arachis"),
    ),
    AllergenSpec(
        canonical_id="nuts",
        tags=(
            "en:nuts",
            "en:tree-nuts",
            "en:almonds",
            "en:hazelnuts",
            "en:cashews",
            "en:walnuts",
            "en:pistachios",
            "nuts",
        ),
        keywords=(
            "tree nut",
            "tree nuts",
            "hazelnut",
            "hazelnuts",
            "almond",
            "almonds",
            "cashew",
            "cashews",
            "walnut",
            "walnuts",
            "pistachio",
            "pistachios",
            "pecan",
            "pecans",
            "macadamia",
            "brazil nut",
        ),
    ),
    AllergenSpec(
        canonical_id="soybeans",
        tags=("en:soybeans", "en:soy", "soybeans", "soy"),
        keywords=(
            "soy",
            "soya",
            "soybean",
            "soybeans",
            "soy flour",
            "soya flour",
            "soy lecithin",
            "soya lecithin",
            "soy protein",
            "tofu",
            "edamame",
        ),
    ),
    AllergenSpec(
        canonical_id="eggs",
        tags=("en:eggs", "en:egg", "eggs", "egg"),
        keywords=("egg", "eggs", "egg white", "egg yolk", "albumin", "ovalbumin", "lysozyme"),
    ),
    AllergenSpec(
        canonical_id="fish",
        tags=("en:fish", "fish"),
        keywords=("fish", "cod", "salmon", "tuna", "anchovy", "anchovies", "sardine"),
    ),
    AllergenSpec(
        canonical_id="crustaceans",
        tags=("en:crustaceans", "en:shellfish", "crustaceans"),
        keywords=("crustacean", "crustaceans", "shrimp", "prawn", "prawns", "crab", "lobster"),
    ),
    AllergenSpec(
        canonical_id="sesame",
        tags=("en:sesame-seeds", "en:sesame", "sesame"),
        keywords=("sesame", "sesame seed", "sesame seeds", "tahini"),
    ),
    AllergenSpec(
        canonical_id="mustard",
        tags=("en:mustard", "mustard"),
        keywords=("mustard", "mustard seed", "mustard seeds"),
    ),
    AllergenSpec(
        canonical_id="celery",
        tags=("en:celery", "celery"),
        keywords=("celery", "celeriac"),
    ),
    AllergenSpec(
        canonical_id="sulphites",
        tags=("en:sulphur-dioxide-and-sulphites", "en:sulphites", "sulphites", "sulfites"),
        keywords=(
            "sulphite",
            "sulphites",
            "sulfite",
            "sulfites",
            "sulphur dioxide",
            "sulfur dioxide",
            "metabisulphite",
            "metabisulfite",
        ),
    ),
)


class AllergenFinding(BaseModel):
    allergen: str
    state: AllergenState
    evidence: list[str] = Field(default_factory=list)


class AllergenAnalysisResult(BaseModel):
    rule_version: str = ALLERGENS_RULE_VERSION
    findings: list[AllergenFinding] = Field(default_factory=list)


def _match_tags(raw_tags: list[str], spec: AllergenSpec) -> list[str]:
    spec_tags = {t.lower() for t in spec.tags}
    matched: list[str] = []
    for tag in raw_tags:
        normalized = tag.strip().lower()
        short = normalized.split(":", 1)[-1]
        if normalized in spec_tags or short in spec_tags or normalized == spec.canonical_id:
            matched.append(tag)
    return matched


def _match_ingredients(
    spec: AllergenSpec,
    source_text: str | None,
    ingredient_analysis: IngredientAnalysisResult | None,
) -> list[str]:
    evidence: list[str] = []
    seen: set[str] = set()

    if ingredient_analysis is not None:
        for item in ingredient_analysis.matched_ingredients:
            if spec.canonical_id in item.allergen_links:
                msg = f"Ingredient match '{item.name}' (from '{item.raw_text}') links to {spec.canonical_id}"
                if msg not in seen:
                    seen.add(msg)
                    evidence.append(msg)

    if source_text:
        lowered = source_text.lower()
        for kw in spec.keywords:
            pattern = rf"\b{re.escape(kw)}\b"
            if re.search(pattern, lowered):
                msg = f"Ingredient text contains '{kw}'"
                if msg not in seen:
                    seen.add(msg)
                    evidence.append(msg)
        for rx in spec.regex_patterns:
            match = re.search(rx, lowered)
            if match:
                msg = f"Ingredient text contains '{match.group(0)}'"
                if msg not in seen:
                    seen.add(msg)
                    evidence.append(msg)

    return evidence


def analyze_allergens(
    product: ProductDetail,
    ingredient_analysis: IngredientAnalysisResult | None = None,
) -> AllergenAnalysisResult:
    """Evaluate all canonical allergens into contains/may_contain/not_declared/unknown/conflicting."""
    declared_tags = product.allergens.declared
    traces_tags = product.allergens.traces
    declarations_known = not product.allergens.unknown
    ingredients_text = product.ingredients.source_text
    ingredients_known = bool(ingredients_text and ingredients_text.strip())

    findings: list[AllergenFinding] = []

    for spec in ALLERGEN_TAXONOMY:
        matched_declared = _match_tags(declared_tags, spec)
        matched_traces = _match_tags(traces_tags, spec)
        matched_ingredients = _match_ingredients(spec, ingredients_text, ingredient_analysis)

        has_declared = bool(matched_declared)
        has_traces = bool(matched_traces)
        has_ingredient = bool(matched_ingredients)

        evidence: list[str] = []
        if has_declared:
            evidence.append(f"Declared in allergen tags: {', '.join(matched_declared)}")
        if has_traces:
            evidence.append(f"Declared as traces (may contain): {', '.join(matched_traces)}")
        evidence.extend(matched_ingredients)

        if has_declared and has_ingredient:
            state: AllergenState = "contains"
        elif has_declared and not ingredients_known:
            evidence.append("Ingredients text is not available to cross-check declared tag.")
            state = "contains"
        elif has_declared and ingredients_known and not has_ingredient:
            evidence.append(
                f"Ingredients text is present but does not list a recognized {spec.canonical_id} ingredient."
            )
            state = "conflicting"
        elif has_ingredient and not has_declared:
            if declarations_known:
                evidence.append(
                    f"Allergen tags are marked complete but do not declare {spec.canonical_id}."
                )
            else:
                evidence.append(
                    f"Found {spec.canonical_id} evidence in ingredients without a declared allergen tag."
                )
            state = "conflicting"
        elif has_traces:
            state = "may_contain"
        elif declarations_known and ingredients_known:
            evidence.append(
                f"Not declared in allergen tags or traces and not found in ingredients text."
            )
            state = "not_declared"
        else:
            missing_parts = []
            if not declarations_known:
                missing_parts.append("allergen declaration")
            if not ingredients_known:
                missing_parts.append("ingredients text")
            evidence.append(
                f"Information not available ({' and '.join(missing_parts)} missing); cannot treat missing data as absent."
            )
            state = "unknown"

        findings.append(
            AllergenFinding(
                allergen=spec.canonical_id,
                state=state,
                evidence=evidence,
            )
        )

    return AllergenAnalysisResult(
        rule_version=ALLERGENS_RULE_VERSION,
        findings=findings,
    )
