"""Allergen evaluation script tracking false negatives (highest risk) and false positives.

Usage:
    python scripts/evaluate_allergens.py
    python scripts/evaluate_allergens.py --cases tests/fixtures/allergen_eval_cases.json
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.intelligence.allergen_service import analyze_allergens
from app.intelligence.ingredient_matcher import analyze_ingredients
from app.schemas.product import ProductAllergens, ProductDetail, ProductIngredients

POSITIVE_OR_UNCERTAIN_STATES = frozenset({"contains", "may_contain", "conflicting", "unknown"})


@dataclass(frozen=True)
class AllergenEvalMetrics:
    total_assertions: int
    exact_matches: int
    false_negatives: list[dict[str, Any]]
    false_positives: list[dict[str, Any]]
    other_mismatches: list[dict[str, Any]]


def evaluate_cases(cases: list[dict[str, Any]]) -> AllergenEvalMetrics:
    """Evaluate allergen_service against reviewable expected-state fixtures."""
    total = 0
    exact = 0
    false_negatives: list[dict[str, Any]] = []
    false_positives: list[dict[str, Any]] = []
    other_mismatches: list[dict[str, Any]] = []

    for case in cases:
        ing_text = case.get("ingredients_text")
        product = ProductDetail(
            barcode="3017620422003",
            name=case["case_id"],
            ingredients=ProductIngredients(source_text=ing_text, normalized=[]),
            allergens=ProductAllergens(
                declared=case.get("declared", []),
                traces=case.get("traces", []),
                unknown=bool(case.get("unknown_declaration", True)),
            ),
        )
        ing_res = analyze_ingredients(ing_text)
        alg_res = analyze_allergens(product, ingredient_analysis=ing_res)
        predicted = {f.allergen: f.state for f in alg_res.findings}

        for allergen, expected_state in case.get("expected", {}).items():
            total += 1
            actual_state = predicted.get(allergen, "missing")
            if actual_state == expected_state:
                exact += 1
                continue

            record = {
                "case_id": case["case_id"],
                "allergen": allergen,
                "expected": expected_state,
                "actual": actual_state,
            }

            # False negative: allergen was expected to be flagged (contains/may_contain/conflicting/unknown)
            # but predicted as `not_declared` (reassuring miss — worst possible failure!)
            if expected_state in POSITIVE_OR_UNCERTAIN_STATES and actual_state == "not_declared":
                false_negatives.append(record)
            elif expected_state == "not_declared" and actual_state in POSITIVE_OR_UNCERTAIN_STATES:
                false_positives.append(record)
            else:
                other_mismatches.append(record)

    return AllergenEvalMetrics(
        total_assertions=total,
        exact_matches=exact,
        false_negatives=false_negatives,
        false_positives=false_positives,
        other_mismatches=other_mismatches,
    )


def format_report(metrics: AllergenEvalMetrics) -> str:
    lines = [
        "=== Allergen Intelligence Evaluation ===",
        f"Total assertions : {metrics.total_assertions}",
        f"Exact matches    : {metrics.exact_matches}/{metrics.total_assertions}",
        "",
        f"[CRITICAL] FALSE NEGATIVES (missed allergen / false 'not_declared'): {len(metrics.false_negatives)}",
    ]
    for fn in metrics.false_negatives:
        lines.append(
            f"  - {fn['case_id']} [{fn['allergen']}]: expected={fn['expected']} actual={fn['actual']}"
        )

    lines.append(f"FALSE POSITIVES (over-flagged 'not_declared'): {len(metrics.false_positives)}")
    for fp in metrics.false_positives:
        lines.append(
            f"  - {fp['case_id']} [{fp['allergen']}]: expected={fp['expected']} actual={fp['actual']}"
        )

    lines.append(f"OTHER STATE MISMATCHES: {len(metrics.other_mismatches)}")
    for om in metrics.other_mismatches:
        lines.append(
            f"  - {om['case_id']} [{om['allergen']}]: expected={om['expected']} actual={om['actual']}"
        )
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate allergen detection accuracy and false negatives.")
    parser.add_argument(
        "--cases",
        default=str(BACKEND_ROOT / "tests" / "fixtures" / "allergen_eval_cases.json"),
        help="Path to JSON allergen evaluation fixture cases.",
    )
    args = parser.parse_args()
    cases = json.loads(Path(args.cases).read_text(encoding="utf-8"))
    metrics = evaluate_cases(cases)
    print(format_report(metrics))
    return 1 if metrics.false_negatives or metrics.other_mismatches else 0


if __name__ == "__main__":
    raise SystemExit(main())
