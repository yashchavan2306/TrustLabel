"""Personalization engine built strictly from user-declared allergies and general allergen findings.

Never alters the general product facts or general assessment.
Unknown, conflicting, or precautionary (may_contain) allergen data for an allergic user
always yields `cannot_confirm` — never a reassuring pass.
"""

from collections.abc import Sequence
from typing import Literal

from pydantic import BaseModel, Field

from app.intelligence.allergen_service import AllergenFinding
from app.schemas.user import UserAllergyResponse

PersonalizationResultCode = Literal["match", "cannot_confirm", "no_match_found"]


class PersonalizationItem(BaseModel):
    allergen: str
    result: PersonalizationResultCode
    evidence: list[str] = Field(default_factory=list)


class PersonalizationResult(BaseModel):
    items: list[PersonalizationItem] = Field(default_factory=list)


def build_personalization(
    declared_allergies: Sequence[UserAllergyResponse],
    allergen_findings: Sequence[AllergenFinding],
) -> PersonalizationResult:
    """Evaluate user-declared allergies against general allergen findings."""
    findings_by_allergen = {f.allergen: f for f in allergen_findings}
    items: list[PersonalizationItem] = []

    for allergy in declared_allergies:
        finding = findings_by_allergen.get(allergy.allergen_id)
        if finding is None:
            items.append(
                PersonalizationItem(
                    allergen=allergy.allergen_id,
                    result="cannot_confirm",
                    evidence=[
                        f"No allergen finding was available for '{allergy.allergen_id}'; cannot confirm from this data."
                    ],
                )
            )
            continue

        if finding.state == "contains":
            items.append(
                PersonalizationItem(
                    allergen=allergy.allergen_id,
                    result="match",
                    evidence=[
                        *finding.evidence,
                        f"Matches your declared allergy to {allergy.canonical_name}.",
                    ],
                )
            )
        elif finding.state == "may_contain":
            items.append(
                PersonalizationItem(
                    allergen=allergy.allergen_id,
                    result="cannot_confirm",
                    evidence=[
                        *finding.evidence,
                        f"Precautionary 'may contain' trace declared for {allergy.canonical_name}; presence cannot be ruled out.",
                    ],
                )
            )
        elif finding.state == "conflicting":
            items.append(
                PersonalizationItem(
                    allergen=allergy.allergen_id,
                    result="cannot_confirm",
                    evidence=[
                        *finding.evidence,
                        f"Conflicting declaration and ingredient evidence for {allergy.canonical_name}; cannot confirm from this data.",
                    ],
                )
            )
        elif finding.state == "unknown":
            items.append(
                PersonalizationItem(
                    allergen=allergy.allergen_id,
                    result="cannot_confirm",
                    evidence=[
                        *finding.evidence,
                        f"Allergen information for {allergy.canonical_name} is not available; cannot confirm from this data.",
                    ],
                )
            )
        else:  # not_declared
            items.append(
                PersonalizationItem(
                    allergen=allergy.allergen_id,
                    result="no_match_found",
                    evidence=[
                        *finding.evidence,
                        f"Not declared in the available label data for {allergy.canonical_name}; this does not guarantee absence.",
                    ],
                )
            )

    return PersonalizationResult(items=items)
