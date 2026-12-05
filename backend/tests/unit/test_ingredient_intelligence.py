from app.intelligence.ingredient_matcher import analyze_ingredients
from app.intelligence.ingredient_parser import parse_ingredients_text
from app.intelligence.knowledge_base import load_starter_knowledge_base
from app.intelligence.rule_versions import INGREDIENTS_RULE_VERSION


def test_parse_empty_and_whitespace_strings():
    for raw in (None, "", "   \t\n "):
        res = parse_ingredients_text(raw)
        assert res.tokens == []
        assert res.unparsed_text is None
        assert res.parser_confidence == 0.0


def test_parse_and_match_emulsifiers_471_and_322():
    result = analyze_ingredients("Wheat flour, Sugar, Emulsifiers (471, 322), Salt")
    assert result.rule_version == INGREDIENTS_RULE_VERSION
    assert result.parser_confidence >= 0.9

    matched_names = [m.name for m in result.matched_ingredients]
    assert "Wheat flour" in matched_names
    assert "Sugar" in matched_names
    assert "Mono- and diglycerides of fatty acids" in matched_names
    assert "Lecithins" in matched_names
    assert "Salt" in matched_names

    e471 = next(m for m in result.matched_ingredients if m.ins_code == "471")
    e322 = next(m for m in result.matched_ingredients if m.ins_code == "322")
    assert e471.match_status == "reference_match"
    assert e471.function == "Emulsifier"
    assert "internal_starter_kb_v1" in (e471.evidence_source or "")
    assert "471" in e471.explanation
    assert e322.match_status == "reference_match"
    assert e322.function == "Emulsifier"


def test_parse_nested_brackets_compound_ingredients_and_percentages():
    text = (
        "Ingredients: Whole wheat (55%); Chocolate coating (Sugar, Cocoa butter, "
        "Emulsifiers (E322 & 471)); Seasoning [Iodised salt, Flavour enhancer (INS 621)], "
        "Exotic Herb Extract"
    )
    result = analyze_ingredients(text)

    names = [m.name for m in result.matched_ingredients]
    assert "Whole grain wheat" in names
    assert "Sugar" in names
    assert "Cocoa butter" in names
    assert "Lecithins" in names
    assert "Mono- and diglycerides of fatty acids" in names
    assert "Salt" in names
    assert "Monosodium glutamate" in names

    # Percentage captured on Whole wheat (55%)
    wheat = next(m for m in result.matched_ingredients if m.name == "Whole grain wheat")
    assert wheat.percentage == 55.0

    # Compound parent preserved
    cocoa = next(m for m in result.matched_ingredients if m.name == "Cocoa butter")
    assert cocoa.parent_ingredient == "Chocolate coating"

    # Unmatched term preserved and surfaced
    assert "Exotic Herb Extract" in result.unmatched_terms
    unmatched = next(m for m in result.matched_ingredients if m.name == "Exotic Herb Extract")
    assert unmatched.match_status == "unmatched"
    assert "preserved for review" in unmatched.explanation


def test_parse_unbalanced_brackets_preserves_unparsed_text_and_lowers_confidence():
    result = analyze_ingredients("Sugar, Skimmed milk powder (8.7%, Broken compound (Cocoa")
    assert result.unparsed_text is not None
    assert "Broken compound" in result.unparsed_text or "Skimmed milk powder" in result.unparsed_text
    assert result.parser_confidence < 0.8
    assert result.unparsed_text in result.unmatched_terms


def test_spelling_variants_and_no_value_judgement_words_in_kb():
    kb = load_starter_knowledge_base()
    forbidden = {"harmful", "toxic", "unsafe", "unhealthy", "healthy", "clean", "safe"}
    for entry in kb:
        combined = f"{entry.canonical_name} {entry.function or ''}".lower()
        assert not (set(combined.split()) & forbidden)

    res = analyze_ingredients("Soya flour, Caramel colour, Iodised salt", kb_entries=kb)
    matched = [m.name for m in res.matched_ingredients if m.match_status == "reference_match"]
    assert matched == ["Soy flour", "Plain caramel", "Salt"]
