"""Parenthesis-aware ingredient parser handling compound ingredients, additives, and confidence."""

import re
from dataclasses import dataclass, field

_LEADING_LABEL_RE = re.compile(r"^\s*ingredients?\s*:\s*", re.IGNORECASE)
_TRAILING_PCT_RE = re.compile(r"\s*(?:\(\s*)?(\d+(?:[.,]\d+)?)\s*%\s*(?:\))?\s*$")
_LEADING_PCT_RE = re.compile(r"^\s*(\d+(?:[.,]\d+)?)\s*%\s+")
_COLON_PREFIX_RE = re.compile(
    r"^\s*(emulsifiers?|stabilizers?|stabilisers?|acidity\s+regulators?|preservatives?|antioxidants?|"
    r"thickeners?|colours?|colors?|flavour\s+enhancers?|flavor\s+enhancers?|raising\s+agents?|sweeteners?|"
    r"gelling\s+agents?|humectants?)\s*:\s*(.+)$",
    re.IGNORECASE,
)
_OUTER_GROUP_RE = re.compile(r"^([^\(\[\)\]]+?)\s*([\(\[])(.+)([\)\]])$")
_INS_OR_E_CODE_RE = re.compile(
    r"^(?:INS|E)?\s*-?\s*(\d{3,4}[a-z]?)(?:\s*\(([ivx]+)\))?$",
    re.IGNORECASE,
)

FUNCTIONAL_CLASS_SINGULAR: dict[str, str] = {
    "emulsifier": "Emulsifier",
    "emulsifiers": "Emulsifier",
    "stabilizer": "Stabilizer",
    "stabilizers": "Stabilizer",
    "stabiliser": "Stabilizer",
    "stabilisers": "Stabilizer",
    "acidity regulator": "Acidity regulator",
    "acidity regulators": "Acidity regulator",
    "preservative": "Preservative",
    "preservatives": "Preservative",
    "antioxidant": "Antioxidant",
    "antioxidants": "Antioxidant",
    "thickener": "Thickener",
    "thickeners": "Thickener",
    "colour": "Colour",
    "colours": "Colour",
    "color": "Colour",
    "colors": "Colour",
    "flavour enhancer": "Flavour enhancer",
    "flavour enhancers": "Flavour enhancer",
    "flavor enhancer": "Flavour enhancer",
    "flavor enhancers": "Flavour enhancer",
    "raising agent": "Raising agent",
    "raising agents": "Raising agent",
    "sweetener": "Sweetener",
    "sweeteners": "Sweetener",
    "gelling agent": "Gelling agent",
    "gelling agents": "Gelling agent",
    "humectant": "Humectant",
    "humectants": "Humectant",
}

SPELLING_VARIANTS: tuple[tuple[str, str], ...] = (
    ("flavour", "flavor"),
    ("colour", "color"),
    ("fibre", "fiber"),
    ("stabiliser", "stabilizer"),
    ("iodised", "iodized"),
    ("soya", "soy"),
)


@dataclass(frozen=True)
class ParsedIngredientToken:
    raw_text: str
    normalized_name: str
    ins_code: str | None = None
    declared_function: str | None = None
    percentage: float | None = None
    parent_ingredient: str | None = None
    qualifiers: tuple[str, ...] = field(default_factory=tuple)


@dataclass(frozen=True)
class IngredientParseResult:
    tokens: list[ParsedIngredientToken]
    unparsed_text: str | None
    parser_confidence: float


def canonicalize_text(text: str) -> str:
    """Normalize casing, hyphens, whitespace, and UK/US spelling variants for matching."""
    cleaned = re.sub(r"\s+", " ", text.strip().lower())
    cleaned = cleaned.replace("-", " ")
    for src, target in SPELLING_VARIANTS:
        cleaned = re.sub(rf"\b{src}\b", target, cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def _has_balanced_brackets(text: str) -> bool:
    stack: list[str] = []
    pairs = {"(": ")", "[": "]"}
    closing = {")": "(", "]": "["}
    for ch in text:
        if ch in pairs:
            stack.append(ch)
        elif ch in closing:
            if not stack or stack[-1] != closing[ch]:
                return False
            stack.pop()
    return len(stack) == 0


def _split_top_level(text: str, extra_and_split: bool = False) -> tuple[list[str], str | None]:
    """Split text on top-level separators (, ; • · newline) while tracking bracket balance."""
    segments: list[str] = []
    current: list[str] = []
    stack: list[str] = []
    pairs = {"(": ")", "[": "]"}
    closing = {")": "(", "]": "["}

    idx = 0
    length = len(text)
    while idx < length:
        ch = text[idx]
        if ch in pairs:
            stack.append(ch)
            current.append(ch)
            idx += 1
        elif ch in closing:
            if not stack or stack[-1] != closing[ch]:
                remainder = ("".join(current) + text[idx:]).strip()
                return segments, remainder or None
            stack.pop()
            current.append(ch)
            idx += 1
        elif ch in {",", ";", "•", "·", "\n"} and not stack:
            seg = "".join(current).strip().rstrip(".")
            if seg:
                segments.append(seg)
            current = []
            idx += 1
        elif extra_and_split and not stack and ch == "&":
            seg = "".join(current).strip().rstrip(".")
            if seg:
                segments.append(seg)
            current = []
            idx += 1
        elif (
            extra_and_split
            and not stack
            and text[idx : idx + 3].lower() == "and"
            and (idx == 0 or text[idx - 1].isspace())
            and (idx + 3 == length or text[idx + 3].isspace())
        ):
            seg = "".join(current).strip().rstrip(".")
            if seg:
                segments.append(seg)
            current = []
            idx += 3
        else:
            current.append(ch)
            idx += 1

    if stack:
        trailing = "".join(current).strip()
        return segments, trailing or None

    trailing = "".join(current).strip().rstrip(".")
    if trailing:
        segments.append(trailing)
    return segments, None


def _extract_percentage(text: str) -> tuple[str, float | None]:
    pct: float | None = None
    cleaned = text.strip()

    match_trail = _TRAILING_PCT_RE.search(cleaned)
    if match_trail:
        pct = float(match_trail.group(1).replace(",", "."))
        cleaned = cleaned[: match_trail.start()].strip()
    else:
        match_lead = _LEADING_PCT_RE.match(cleaned)
        if match_lead:
            pct = float(match_lead.group(1).replace(",", "."))
            cleaned = cleaned[match_lead.end() :].strip()

    return cleaned, pct


def _extract_ins_code(text: str) -> str | None:
    match = _INS_OR_E_CODE_RE.match(text.strip())
    if not match:
        return None
    base = match.group(1).lower()
    roman = match.group(2)
    return f"{base}{roman.lower()}" if roman else base


def _parse_segment(
    segment: str,
    parent_ingredient: str | None = None,
    inherited_function: str | None = None,
) -> tuple[list[ParsedIngredientToken], list[str]]:
    raw = segment.strip().rstrip(".")
    if not raw:
        return [], []

    colon_match = _COLON_PREFIX_RE.match(raw)
    if colon_match:
        func_key = re.sub(r"\s+", " ", colon_match.group(1).strip().lower())
        func_label = FUNCTIONAL_CLASS_SINGULAR.get(func_key, colon_match.group(1).strip().title())
        rest = colon_match.group(2).strip()
        return _parse_segment(rest, parent_ingredient=parent_ingredient, inherited_function=func_label)

    cleaned, pct = _extract_percentage(raw)
    if not cleaned:
        return [], [raw]

    # Check if segment ends with a bracketed group e.g. "Emulsifiers (471, 322)" or "Chocolate (Sugar, Milk)"
    group_match = _OUTER_GROUP_RE.match(cleaned)
    if group_match:
        prefix = group_match.group(1).strip()
        open_b, inner, close_b = group_match.group(2), group_match.group(3).strip(), group_match.group(4)
        expected_close = ")" if open_b == "(" else "]"

        if close_b != expected_close or not _has_balanced_brackets(inner):
            return [], [raw]

        prefix_key = re.sub(r"\s+", " ", prefix.lower())
        func_from_prefix = FUNCTIONAL_CLASS_SINGULAR.get(prefix_key)

        inner_parts, inner_unparsed = _split_top_level(inner, extra_and_split=True)
        if inner_unparsed:
            return [], [raw]

        # Case A: Functional class + additive codes, e.g. "Emulsifiers (471, 322)"
        if func_from_prefix and inner_parts:
            code_tokens: list[ParsedIngredientToken] = []
            all_codes = all(_extract_ins_code(part) is not None for part in inner_parts)
            if all_codes:
                for part in inner_parts:
                    code = _extract_ins_code(part)
                    code_tokens.append(
                        ParsedIngredientToken(
                            raw_text=f"{prefix} ({part})",
                            normalized_name=canonicalize_text(part),
                            ins_code=code,
                            declared_function=func_from_prefix,
                            percentage=pct,
                            parent_ingredient=parent_ingredient,
                        )
                    )
                return code_tokens, []

            # Named additives under functional class, e.g. "Emulsifier (Soy lecithin)"
            tokens: list[ParsedIngredientToken] = []
            unparsed: list[str] = []
            for part in inner_parts:
                sub_tokens, sub_unparsed = _parse_segment(
                    part,
                    parent_ingredient=parent_ingredient,
                    inherited_function=func_from_prefix,
                )
                tokens.extend(sub_tokens)
                unparsed.extend(sub_unparsed)
            return tokens, unparsed

        # Case B: Compound ingredient with multiple sub-ingredients, e.g. "Chocolate coating (Sugar, Cocoa butter, Emulsifiers (471, 322))"
        if len(inner_parts) > 1 or any("(" in p or "[" in p for p in inner_parts):
            tokens = []
            unparsed = []
            for part in inner_parts:
                sub_tokens, sub_unparsed = _parse_segment(
                    part,
                    parent_ingredient=prefix,
                    inherited_function=inherited_function,
                )
                tokens.extend(sub_tokens)
                unparsed.extend(sub_unparsed)
            return tokens, unparsed

        # Case C: Single qualifier / alternative name e.g. "Lecithins (Soy)" or "Baking soda (Sodium bicarbonate)"
        single_inner = inner_parts[0] if inner_parts else inner
        inner_code = _extract_ins_code(single_inner)
        return [
            ParsedIngredientToken(
                raw_text=raw,
                normalized_name=canonicalize_text(prefix),
                ins_code=inner_code,
                declared_function=inherited_function,
                percentage=pct,
                parent_ingredient=parent_ingredient,
                qualifiers=(single_inner,) if inner_code is None else (),
            )
        ], []

    # Plain or INS/E-code token
    code = _extract_ins_code(cleaned)
    return [
        ParsedIngredientToken(
            raw_text=raw,
            normalized_name=canonicalize_text(cleaned),
            ins_code=code,
            declared_function=inherited_function,
            percentage=pct,
            parent_ingredient=parent_ingredient,
        )
    ], []


def parse_ingredients_text(ingredients_text: str | None) -> IngredientParseResult:
    """Parse raw label ingredients into structured tokens with confidence and unparsed text."""
    if not ingredients_text or not ingredients_text.strip():
        return IngredientParseResult(tokens=[], unparsed_text=None, parser_confidence=0.0)

    cleaned = _LEADING_LABEL_RE.sub("", ingredients_text.strip())
    top_segments, top_unparsed = _split_top_level(cleaned, extra_and_split=False)

    tokens: list[ParsedIngredientToken] = []
    unparsed_parts: list[str] = []
    if top_unparsed:
        unparsed_parts.append(top_unparsed)

    for seg in top_segments:
        seg_tokens, seg_unparsed = _parse_segment(seg)
        tokens.extend(seg_tokens)
        unparsed_parts.extend(seg_unparsed)

    unparsed_text = "; ".join(unparsed_parts) if unparsed_parts else None

    if not tokens and unparsed_text:
        confidence = 0.15
    elif not tokens:
        confidence = 0.0
    else:
        total_items = len(tokens) + len(unparsed_parts)
        base_ratio = len(tokens) / max(1, total_items)
        penalty = 0.25 if unparsed_text else 0.0
        # Penalize suspiciously long unsplit clauses (> 10 words)
        long_clause_penalty = 0.15 if any(len(t.normalized_name.split()) > 10 for t in tokens) else 0.0
        confidence = round(max(0.0, min(1.0, base_ratio - penalty - long_clause_penalty)), 2)

    return IngredientParseResult(
        tokens=tokens,
        unparsed_text=unparsed_text,
        parser_confidence=confidence,
    )
