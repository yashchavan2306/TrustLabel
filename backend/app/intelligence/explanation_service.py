"""Plain-language explanation layer grounded strictly in deterministic findings.

Rules:
- Receives ONLY structured findings and verified product metadata.
- Never invents values, claims allergen-free, alters scores, makes medical claims,
  or treats unknown/conflicting matches as confirmed.
- Explicitly mentions data gaps.
- AI_API_KEY is optional; deterministic explanations work fully when AI is off.
"""

import json
import logging
import re
from typing import Any, Literal

import httpx
from pydantic import BaseModel, Field

from app.core.config import Settings
from app.schemas.analysis import ProductAnalysisResponse
from app.schemas.product import ProductDetail
from app.services.explanation_cache import ExplanationCache

logger = logging.getLogger(__name__)

FORBIDDEN_CLAIM_PATTERNS: tuple[re.Pattern[str], ...] = tuple(
    re.compile(pat, re.IGNORECASE)
    for pat in (
        r"\ballergen[\s\-]+free\b",
        r"\bfree\s+from\b",
        r"\bguaranteed\s+safe\b",
        r"\bsafe\s+to\s+eat\b",
        r"\bsafe\s+for\s+you\b",
        r"\bhealthy\b",
        r"\bunhealthy\b",
        r"\bharmful\b",
        r"\btoxic\b",
        r"\bclean\s+eating\b",
        r"\bgood\s+for\s+you\b",
        r"\bdiagnos(?:e|is)\b",
        r"\bcure[sd]?\b",
        r"\bprevent\s+disease\b",
    )
)

LIMITATION_NOTICE = (
    "This summary is derived from available product label data only. "
    "It is not medical advice and does not guarantee that a product is free of allergens."
)


class ProductExplanationResponse(BaseModel):
    barcode: str
    explanation: str
    source: Literal["deterministic", "llm"]
    cached: bool = False
    data_gaps_noted: list[str] = Field(default_factory=list)
    rule_versions: dict[str, str]
    disclaimer: str = LIMITATION_NOTICE


def _collect_data_gaps(product: ProductDetail, analysis: ProductAnalysisResponse) -> list[str]:
    gaps: list[str] = []
    if analysis.data_quality.missing_fields:
        gaps.append(
            f"Missing product fields: {', '.join(analysis.data_quality.missing_fields[:6])}"
            + ("..." if len(analysis.data_quality.missing_fields) > 6 else "")
        )
    unknown_allergens = [
        f.allergen for f in analysis.allergens.findings if f.state in ("unknown", "conflicting")
    ]
    if unknown_allergens:
        gaps.append(
            f"Uncertain or conflicting allergen data for: {', '.join(unknown_allergens)}"
        )
    if analysis.processing.classification == "insufficient_evidence":
        gaps.append("Processing level could not be classified due to insufficient ingredient evidence.")
    if analysis.ingredients.unmatched_terms:
        gaps.append(
            f"Unrecognized ingredient terms preserved for review: {', '.join(analysis.ingredients.unmatched_terms[:4])}"
        )
    if product.nutrition.basis == "serving":
        gaps.append("Nutrition is declared per serving only; per-100g/100ml thresholds were not applied.")
    return gaps


def _build_deterministic_explanation(
    product: ProductDetail,
    analysis: ProductAnalysisResponse,
    data_gaps: list[str],
) -> str:
    name = product.name or f"Product {product.barcode}"
    parts: list[str] = []

    above = [f for f in analysis.nutrition.findings if f.status == "above_threshold"]
    within = [f for f in analysis.nutrition.findings if f.status == "within_threshold"]
    if above:
        above_desc = ", ".join(
            f"{f.field} ({f.value} {f.unit} per {f.basis})" for f in above
        )
        parts.append(f"{name} is above configured thresholds for: {above_desc}.")
    elif within:
        parts.append(f"Declared nutrients evaluated for {name} are within configured thresholds.")
    else:
        parts.append(f"Nutrition threshold comparisons could not be completed for {name}.")

    contains = [f.allergen for f in analysis.allergens.findings if f.state == "contains"]
    may_contain = [f.allergen for f in analysis.allergens.findings if f.state == "may_contain"]
    conflicting = [f.allergen for f in analysis.allergens.findings if f.state == "conflicting"]

    if contains:
        parts.append(f"Declared/detected allergens: {', '.join(contains)}.")
    if may_contain:
        parts.append(f"Precautionary traces declared for: {', '.join(may_contain)}.")
    if conflicting:
        parts.append(
            f"Conflicting allergen evidence (tags vs ingredients) for: {', '.join(conflicting)}."
        )

    if analysis.personalization is not None and analysis.personalization.items:
        personal_notes = [
            f"{item.allergen}: {item.result}" for item in analysis.personalization.items
        ]
        parts.append(f"Personalized allergy check: {'; '.join(personal_notes)}.")

    if data_gaps:
        parts.append(f"Data gaps & limitations: {' '.join(data_gaps)}")

    return " ".join(parts)


def is_explanation_safe(text: str, data_gaps: list[str]) -> bool:
    """Reject LLM text that violates product wording principles or hides data gaps."""
    if not text or not text.strip():
        return False
    for pattern in FORBIDDEN_CLAIM_PATTERNS:
        if pattern.search(text):
            return False
    if data_gaps:
        lowered = text.lower()
        if not any(
            cue in lowered
            for cue in ("missing", "not available", "unknown", "uncertain", "conflict", "insufficient", "unrecognized", "per serving")
        ):
            return False
    return True


def _build_structured_prompt_payload(
    product: ProductDetail,
    analysis: ProductAnalysisResponse,
    data_gaps: list[str],
) -> dict[str, Any]:
    return {
        "product": {
            "barcode": product.barcode,
            "name": product.name,
            "brand": product.brand,
            "nutrition_basis": product.nutrition.basis,
        },
        "rule_versions": analysis.rule_versions.model_dump(),
        "nutrition_findings": [f.model_dump() for f in analysis.nutrition.findings],
        "allergen_findings": [f.model_dump() for f in analysis.allergens.findings],
        "processing": analysis.processing.model_dump(),
        "data_quality": analysis.data_quality.model_dump(),
        "assessment": analysis.assessment.model_dump(),
        "personalization": (
            analysis.personalization.model_dump() if analysis.personalization else None
        ),
        "data_gaps": data_gaps,
    }


class ExplanationService:
    """Generates and caches grounded explanations with optional LLM synthesis."""

    def __init__(
        self,
        settings: Settings,
        cache: ExplanationCache | None = None,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._cache = cache or ExplanationCache(ttl_seconds=settings.EXPLANATION_CACHE_TTL_SECONDS)
        self._external_client = http_client

    async def explain(
        self,
        product: ProductDetail,
        analysis: ProductAnalysisResponse,
        user_id: str | None = None,
    ) -> ProductExplanationResponse:
        rule_versions = analysis.rule_versions.model_dump()
        data_gaps = _collect_data_gaps(product, analysis)

        if user_id is not None and analysis.personalization is not None:
            allergy_sig = ",".join(
                sorted(f"{i.allergen}:{i.result}" for i in analysis.personalization.items)
            )
            cache_key = self._cache.personalized_key(
                user_id=user_id,
                barcode=product.barcode,
                rule_versions=rule_versions,
                allergy_signature=allergy_sig,
            )
        else:
            cache_key = self._cache.general_key(
                barcode=product.barcode,
                rule_versions=rule_versions,
            )

        cached_entry = self._cache.get(cache_key)
        if cached_entry is not None:
            return cached_entry.model_copy(update={"cached": True})

        explanation_text: str | None = None
        source: Literal["deterministic", "llm"] = "deterministic"

        if self._settings.AI_API_KEY and self._settings.AI_API_KEY.strip():
            candidate = await self._call_llm(product, analysis, data_gaps)
            if candidate and is_explanation_safe(candidate, data_gaps):
                explanation_text = candidate
                source = "llm"

        if explanation_text is None:
            explanation_text = _build_deterministic_explanation(product, analysis, data_gaps)
            source = "deterministic"

        result = ProductExplanationResponse(
            barcode=product.barcode,
            explanation=explanation_text,
            source=source,
            cached=False,
            data_gaps_noted=data_gaps,
            rule_versions=rule_versions,
            disclaimer=LIMITATION_NOTICE,
        )
        self._cache.set(cache_key, result)
        return result

    async def _call_llm(
        self,
        product: ProductDetail,
        analysis: ProductAnalysisResponse,
        data_gaps: list[str],
    ) -> str | None:
        base_url = self._settings.AI_API_BASE_URL.rstrip("/")
        url = f"{base_url}/chat/completions"
        structured = _build_structured_prompt_payload(product, analysis, data_gaps)

        system_prompt = (
            "You explain structured food product analysis findings in clear, neutral plain language. "
            "Use ONLY the provided JSON facts. Never invent values, never say 'safe', 'healthy', "
            "'unhealthy', 'harmful', 'allergen-free', or 'free from', never invent or change scores, "
            "never make medical claims, never treat unknown/conflicting data as confirmed, and always "
            "mention every listed data gap."
        )
        payload = {
            "model": self._settings.AI_MODEL,
            "temperature": 0.1,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": json.dumps(structured)},
            ],
        }
        headers = {
            "Authorization": f"Bearer {self._settings.AI_API_KEY}",
            "Content-Type": "application/json",
        }

        owns_client = self._external_client is None
        client = self._external_client or httpx.AsyncClient(
            timeout=httpx.Timeout(self._settings.AI_TIMEOUT_SECONDS)
        )
        try:
            res = await client.post(url, json=payload, headers=headers)
            res.raise_for_status()
            body = res.json()
            return body["choices"][0]["message"]["content"].strip()
        except (httpx.HTTPError, json.JSONDecodeError, KeyError, IndexError, TypeError) as exc:
            logger.warning("LLM explanation unavailable (%s); falling back to deterministic.", type(exc).__name__)
            return None
        finally:
            if owns_client:
                await client.aclose()
