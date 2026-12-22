"""Deterministic ingredient matching against the starter knowledge base."""

import re
from collections.abc import Sequence
from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.ingredient_parser import (
    ParsedIngredientToken,
    canonicalize_text,
    parse_ingredients_text,
)
from app.intelligence.knowledge_base import (
    KnowledgeBaseEntry,
    load_starter_knowledge_base,
)
from app.intelligence.rule_versions import INGREDIENTS_RULE_VERSION


class MatchedIngredientFinding(BaseModel):
    raw_text: str
    name: str
    match_status: Literal["reference_match", "unmatched"]
    ins_code: str | None = None
    function: str | None = None
    allergen_links: list[str] = Field(default_factory=list)
    evidence_source: str | None = None
    percentage: float | None = None
    parent_ingredient: str | None = None
    explanation: str


class IngredientAnalysisResult(BaseModel):
    rule_version: str = INGREDIENTS_RULE_VERSION
    parser_confidence: float
    matched_ingredients: list[MatchedIngredientFinding] = Field(default_factory=list)
    unmatched_terms: list[str] = Field(default_factory=list)
    unparsed_text: str | None = None


def _build_lookup_indexes(
    entries: Sequence[KnowledgeBaseEntry],
) -> tuple[dict[str, KnowledgeBaseEntry], dict[str, tuple[KnowledgeBaseEntry, str]]]:
    by_ins: dict[str, KnowledgeBaseEntry] = {}
    by_name: dict[str, tuple[KnowledgeBaseEntry, str]] = {}

    for entry in entries:
        if entry.ins_code:
            code_key = entry.ins_code.lower()
            by_ins[code_key] = entry
            # Also index numeric prefix e.g. "500ii" -> "500" if not already claimed
            numeric_prefix = re.match(r"^(\d+)", code_key)
            if numeric_prefix and numeric_prefix.group(1) not in by_ins:
                by_ins[numeric_prefix.group(1)] = entry

        by_name[canonicalize_text(entry.canonical_name)] = (entry, "canonical_name")
        for alias in entry.aliases:
            alias_key = canonicalize_text(alias)
            if alias_key and alias_key not in by_name:
                by_name[alias_key] = (entry, f"alias:{alias}")

    return by_ins, by_name


def _match_token(
    token: ParsedIngredientToken,
    by_ins: dict[str, KnowledgeBaseEntry],
    by_name: dict[str, tuple[KnowledgeBaseEntry, str]],
) -> MatchedIngredientFinding:
    # 1. INS / E code match
    if token.ins_code:
        code_key = token.ins_code.lower()
        entry = by_ins.get(code_key)
        if entry is None:
            numeric_prefix = re.match(r"^(\d+)", code_key)
            if numeric_prefix:
                entry = by_ins.get(numeric_prefix.group(1))
        if entry is not None:
            func = entry.function or token.declared_function
            return MatchedIngredientFinding(
                raw_text=token.raw_text,
                name=entry.canonical_name,
                match_status="reference_match",
                ins_code=entry.ins_code or token.ins_code,
                function=func,
                allergen_links=list(entry.allergen_links),
                evidence_source=f"{entry.evidence_source} (ins_code:{token.ins_code})",
                percentage=token.percentage,
                parent_ingredient=token.parent_ingredient,
                explanation=(
                    f"Matched additive code '{token.ins_code}' in '{token.raw_text}' to '{entry.canonical_name}'"
                    + (f" (function: {func})." if func else ".")
                ),
            )

    # 2. Canonical name / alias match (and check single qualifier e.g. "Baking soda (Sodium bicarbonate)")
    search_candidates = [token.normalized_name] + [
        canonicalize_text(q) for q in token.qualifiers
    ]
    for candidate in search_candidates:
        if candidate in by_name:
            entry, match_kind = by_name[candidate]
            func = entry.function or token.declared_function
            return MatchedIngredientFinding(
                raw_text=token.raw_text,
                name=entry.canonical_name,
                match_status="reference_match",
                ins_code=entry.ins_code,
                function=func,
                allergen_links=list(entry.allergen_links),
                evidence_source=f"{entry.evidence_source} ({match_kind})",
                percentage=token.percentage,
                parent_ingredient=token.parent_ingredient,
                explanation=(
                    f"Matched '{token.raw_text}' to '{entry.canonical_name}' via {match_kind}"
                    + (f" (function: {func})." if func else ".")
                ),
            )

    # 3. Unmatched term: preserve and surface transparently
    return MatchedIngredientFinding(
        raw_text=token.raw_text,
        name=token.raw_text,
        match_status="unmatched",
        ins_code=token.ins_code,
        function=token.declared_function,
        allergen_links=[],
        evidence_source=None,
        percentage=token.percentage,
        parent_ingredient=token.parent_ingredient,
        explanation=(
            f"Term '{token.raw_text}' was not matched in the starter knowledge base and is preserved for review."
        ),
    )


def analyze_ingredients(
    ingredients_text: str | None,
    kb_entries: Sequence[KnowledgeBaseEntry] | None = None,
) -> IngredientAnalysisResult:
    """Parse ingredient text and match tokens deterministically against the reference KB."""
    entries = kb_entries if kb_entries is not None else load_starter_knowledge_base()
    by_ins, by_name = _build_lookup_indexes(entries)

    parsed = parse_ingredients_text(ingredients_text)
    findings: list[MatchedIngredientFinding] = []
    unmatched_terms: list[str] = []

    for token in parsed.tokens:
        finding = _match_token(token, by_ins, by_name)
        findings.append(finding)
        if finding.match_status == "unmatched":
            unmatched_terms.append(finding.raw_text)

    if parsed.unparsed_text:
        unmatched_terms.append(parsed.unparsed_text)

    return IngredientAnalysisResult(
        rule_version=INGREDIENTS_RULE_VERSION,
        parser_confidence=parsed.parser_confidence,
        matched_ingredients=findings,
        unmatched_terms=unmatched_terms,
        unparsed_text=parsed.unparsed_text,
    )
