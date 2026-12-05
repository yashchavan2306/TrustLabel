"""Single source of truth for deterministic intelligence rule versions."""

NUTRITION_RULE_VERSION = "1.0"
INGREDIENTS_RULE_VERSION = "1.0"
ALLERGENS_RULE_VERSION = "1.0"
PROCESSING_RULE_VERSION = "1.0"
DATA_QUALITY_RULE_VERSION = "1.0"
ASSESSMENT_RULE_VERSION = "1.0"


def get_rule_versions() -> dict[str, str]:
    """Return the active rule versions included in every analysis response."""
    return {
        "nutrition": NUTRITION_RULE_VERSION,
        "ingredients": INGREDIENTS_RULE_VERSION,
        "allergens": ALLERGENS_RULE_VERSION,
        "processing": PROCESSING_RULE_VERSION,
    }
