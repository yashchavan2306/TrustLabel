import uuid
from datetime import datetime, timezone

from app.intelligence.allergen_service import AllergenFinding
from app.intelligence.personalization_service import build_personalization
from app.schemas.user import UserAllergyResponse


def _user_allergy(allergen_id: str, canonical_name: str) -> UserAllergyResponse:
    return UserAllergyResponse(
        id=uuid.uuid4(),
        allergen_id=allergen_id,
        canonical_name=canonical_name,
        created_at=datetime.now(timezone.utc),
    )


def test_personalization_maps_all_five_allergen_states_safely():
    allergies = [
        _user_allergy("milk", "Milk"),
        _user_allergy("peanuts", "Peanuts"),
        _user_allergy("nuts", "Tree Nuts"),
        _user_allergy("soybeans", "Soybeans"),
        _user_allergy("gluten", "Gluten"),
    ]
    findings = [
        AllergenFinding(allergen="milk", state="contains", evidence=["Declared en:milk"]),
        AllergenFinding(allergen="peanuts", state="unknown", evidence=["Missing declaration"]),
        AllergenFinding(allergen="nuts", state="conflicting", evidence=["Tag/ingredient mismatch"]),
        AllergenFinding(allergen="soybeans", state="may_contain", evidence=["Traces of soy"]),
        AllergenFinding(allergen="gluten", state="not_declared", evidence=["Not declared"]),
    ]

    res = build_personalization(allergies, findings)
    by_allergen = {item.allergen: item for item in res.items}

    assert by_allergen["milk"].result == "match"
    # Unknown, conflicting, and may_contain MUST NEVER be a pass -> cannot_confirm
    assert by_allergen["peanuts"].result == "cannot_confirm"
    assert by_allergen["nuts"].result == "cannot_confirm"
    assert by_allergen["soybeans"].result == "cannot_confirm"
    assert by_allergen["gluten"].result == "no_match_found"
    assert "does not guarantee" in " ".join(by_allergen["gluten"].evidence)
