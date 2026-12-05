"""Product data coverage experiment script for Open Food Facts evaluation.

Reads an input CSV (`barcode,brand,category`), queries ProductService politely
with the configured User-Agent and rate-limit delay, and writes:
  1. A per-product CSV report.
  2. A Markdown summary with overall and per-category coverage percentages.

Usage:
    python scripts/coverage_experiment.py \
        --input scripts/sample_barcodes.csv \
        --output-csv coverage_per_product.csv \
        --output-md coverage_summary.md \
        --delay-seconds 4.0
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import sys
from collections import defaultdict
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path

# Allow direct invocation via `python scripts/coverage_experiment.py` from backend/
# or `python backend/scripts/coverage_experiment.py` from repo root.
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import get_settings
from app.core.exceptions import AppException
from app.database.mongodb import close_mongodb, get_mongo_db, init_mongodb
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductLookupResponse, ProductNutrition
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService

NUTRIENT_VALUE_FIELDS = (
    "energy_kcal",
    "carbohydrates_g",
    "sugars_g",
    "fat_g",
    "saturated_fat_g",
    "protein_g",
    "fibre_g",
    "sodium_mg",
    "salt_g",
)

OUTPUT_CSV_FIELDS = [
    "barcode",
    "input_brand",
    "category",
    "found",
    "lookup_status",
    "product_name",
    "has_ingredients",
    "has_usable_nutrition",
    "has_allergen_info",
    "has_image",
    "last_modified",
    "source_age_days",
    "data_quality_status",
]


@dataclass(frozen=True)
class SampleInputRow:
    barcode: str
    brand: str
    category: str


@dataclass(frozen=True)
class CoverageRowResult:
    barcode: str
    input_brand: str
    category: str
    found: bool
    lookup_status: str
    product_name: str | None
    has_ingredients: bool
    has_usable_nutrition: bool
    has_allergen_info: bool
    has_image: bool
    last_modified: str | None
    source_age_days: float | None
    data_quality_status: str | None


def load_input_csv(csv_path: Path) -> list[SampleInputRow]:
    """Read barcode, brand, and category rows from the input CSV."""
    rows: list[SampleInputRow] = []
    with csv_path.open("r", encoding="utf-8", newline="") as handle:
        filtered_lines = (
            line for line in handle if line.strip() and not line.lstrip().startswith("#")
        )
        reader = csv.DictReader(filtered_lines)
        for raw in reader:
            barcode = (raw.get("barcode") or "").strip()
            brand = (raw.get("brand") or "").strip()
            category = (raw.get("category") or "Uncategorized").strip() or "Uncategorized"
            if barcode:
                rows.append(SampleInputRow(barcode=barcode, brand=brand, category=category))
    return rows


def has_usable_nutrition(nutrition: ProductNutrition) -> bool:
    if nutrition.basis is None:
        return False
    return any(getattr(nutrition, field) is not None for field in NUTRIENT_VALUE_FIELDS)


def evaluate_product_response(
    row: SampleInputRow,
    response: ProductLookupResponse,
    now: datetime,
) -> CoverageRowResult:
    product = response.product
    last_modified_dt = response.source.last_modified
    age_days: float | None = None
    last_modified_iso: str | None = None

    if last_modified_dt is not None:
        last_modified_iso = last_modified_dt.isoformat()
        age_days = round(max(0.0, (now - last_modified_dt).total_seconds() / 86400.0), 1)

    return CoverageRowResult(
        barcode=row.barcode,
        input_brand=row.brand,
        category=row.category,
        found=True,
        lookup_status=response.status,
        product_name=product.name,
        has_ingredients=bool(product.ingredients.source_text),
        has_usable_nutrition=has_usable_nutrition(product.nutrition),
        has_allergen_info=(not product.allergens.unknown) or bool(product.allergens.traces),
        has_image=bool(product.image_url),
        last_modified=last_modified_iso,
        source_age_days=age_days,
        data_quality_status=response.data_quality.status,
    )


async def run_coverage_experiment(
    input_rows: list[SampleInputRow],
    service: ProductService,
    delay_seconds: float = 4.0,
) -> list[CoverageRowResult]:
    """Query ProductService sequentially with a polite delay between requests."""
    results: list[CoverageRowResult] = []
    total = len(input_rows)

    for idx, row in enumerate(input_rows):
        now = datetime.now(timezone.utc)
        try:
            response = await service.get_product(row.barcode)
            results.append(evaluate_product_response(row, response, now))
        except AppException as exc:
            results.append(
                CoverageRowResult(
                    barcode=row.barcode,
                    input_brand=row.brand,
                    category=row.category,
                    found=False,
                    lookup_status=exc.code,
                    product_name=None,
                    has_ingredients=False,
                    has_usable_nutrition=False,
                    has_allergen_info=False,
                    has_image=False,
                    last_modified=None,
                    source_age_days=None,
                    data_quality_status=None,
                )
            )

        if delay_seconds > 0 and idx < total - 1:
            await asyncio.sleep(delay_seconds)

    return results


def write_results_csv(results: list[CoverageRowResult], output_csv: Path) -> None:
    output_csv.parent.mkdir(parents=True, exist_ok=True)
    with output_csv.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=OUTPUT_CSV_FIELDS)
        writer.writeheader()
        for row in results:
            data = asdict(row)
            writer.writerow({k: ("" if data[k] is None else data[k]) for k in OUTPUT_CSV_FIELDS})


def _pct(numerator: int, denominator: int) -> str:
    if denominator == 0:
        return "0.0%"
    return f"{(numerator / denominator) * 100:.1f}%"


def _summarize_group(rows: list[CoverageRowResult]) -> dict[str, str]:
    total = len(rows)
    found_rows = [r for r in rows if r.found]
    found_count = len(found_rows)
    ages = [r.source_age_days for r in found_rows if r.source_age_days is not None]
    avg_age = f"{sum(ages) / len(ages):.1f}" if ages else "N/A"

    return {
        "total": str(total),
        "found": f"{found_count} ({_pct(found_count, total)})",
        "ingredients": f"{sum(r.has_ingredients for r in found_rows)} ({_pct(sum(r.has_ingredients for r in found_rows), total)})",
        "nutrition": f"{sum(r.has_usable_nutrition for r in found_rows)} ({_pct(sum(r.has_usable_nutrition for r in found_rows), total)})",
        "allergens": f"{sum(r.has_allergen_info for r in found_rows)} ({_pct(sum(r.has_allergen_info for r in found_rows), total)})",
        "image": f"{sum(r.has_image for r in found_rows)} ({_pct(sum(r.has_image for r in found_rows), total)})",
        "avg_age_days": avg_age,
    }


def render_markdown_summary(
    results: list[CoverageRowResult],
    generated_at: datetime,
    user_agent: str,
) -> str:
    overall = _summarize_group(results)
    by_category: dict[str, list[CoverageRowResult]] = defaultdict(list)
    for row in results:
        by_category[row.category].append(row)

    lines = [
        "# Open Food Facts Product Coverage Summary",
        "",
        f"- **Generated at (UTC):** {generated_at.isoformat()}",
        f"- **Products tested:** {len(results)}",
        f"- **User-Agent:** `{user_agent}`",
        "",
        "## Overall Coverage",
        "",
        "| Total | Found | Ingredients | Usable Nutrition | Allergen Info | Image | Avg Source Age (days) |",
        "|---:|---:|---:|---:|---:|---:|---:|",
        f"| {overall['total']} | {overall['found']} | {overall['ingredients']} | {overall['nutrition']} | {overall['allergens']} | {overall['image']} | {overall['avg_age_days']} |",
        "",
        "## Coverage by Category",
        "",
        "| Category | Total | Found | Ingredients | Usable Nutrition | Allergen Info | Image | Avg Source Age (days) |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]

    for category in sorted(by_category):
        stats = _summarize_group(by_category[category])
        lines.append(
            f"| {category} | {stats['total']} | {stats['found']} | {stats['ingredients']} | {stats['nutrition']} | {stats['allergens']} | {stats['image']} | {stats['avg_age_days']} |"
        )

    lines.extend(
        [
            "",
            "## Notes",
            "- Percentages are computed over total barcodes tested in each row/category.",
            "- Complete the manual label agreement audit against physical packaging in `docs/coverage-results.md`.",
            "",
        ]
    )
    return "\n".join(lines)


async def _async_main(args: argparse.Namespace) -> int:
    settings = get_settings()
    await init_mongodb(settings)
    try:
        repo = ProductRepository(get_mongo_db())
        off_client = OpenFoodFactsClient(settings=settings)
        service = ProductService(repository=repo, off_client=off_client, settings=settings)

        input_rows = load_input_csv(Path(args.input))
        results = await run_coverage_experiment(
            input_rows=input_rows,
            service=service,
            delay_seconds=args.delay_seconds,
        )
        write_results_csv(results, Path(args.output_csv))
        summary_md = render_markdown_summary(
            results=results,
            generated_at=datetime.now(timezone.utc),
            user_agent=settings.OPEN_FOOD_FACTS_USER_AGENT,
        )
        output_md_path = Path(args.output_md)
        output_md_path.parent.mkdir(parents=True, exist_ok=True)
        output_md_path.write_text(summary_md, encoding="utf-8")
        print(f"Processed {len(results)} barcodes -> {args.output_csv}, {args.output_md}")
        return 0
    finally:
        await close_mongodb()


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run Open Food Facts product coverage experiment.")
    parser.add_argument("--input", required=True, help="Path to input CSV (barcode,brand,category).")
    parser.add_argument(
        "--output-csv",
        default="coverage_per_product.csv",
        help="Output path for per-product CSV.",
    )
    parser.add_argument(
        "--output-md",
        default="coverage_summary.md",
        help="Output path for Markdown summary.",
    )
    parser.add_argument(
        "--delay-seconds",
        type=float,
        default=4.0,
        help="Polite delay in seconds between product lookups (default: 4.0).",
    )
    return parser.parse_args(argv)


def main() -> int:
    args = parse_args()
    return asyncio.run(_async_main(args))


if __name__ == "__main__":
    raise SystemExit(main())
