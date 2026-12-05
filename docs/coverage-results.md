# Open Food Facts Coverage & Label Agreement Experiment

> **Status:** `PLACEHOLDER: run backend/scripts/coverage_experiment.py against 100–200 real Indian packaged-food barcodes and paste measured results below. Do not fabricate numbers.`

---

## 1. Experiment Setup

- **Sample size target:** 100–200 packaged food products across common Indian retail categories (snacks, instant noodles, biscuits, dairy, beverages, breakfast cereals, condiments).
- **Command used:**
  ```bash
  cd backend
  python scripts/coverage_experiment.py \
    --input scripts/indian_barcodes.csv \
    --output-csv coverage_per_product.csv \
    --output-md coverage_summary.md \
    --delay-seconds 4.0
  ```
- **Run date (UTC):** `PLACEHOLDER: YYYY-MM-DD`
- **User-Agent used:** `PLACEHOLDER`

---

## 2. Automated Coverage Summary

_Paste the generated summary tables from `coverage_summary.md` below:_

### Overall Coverage

| Total | Found | Ingredients | Usable Nutrition | Allergen Info | Image | Avg Source Age (days) |
|---:|---:|---:|---:|---:|---:|---:|
| `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` |

### Coverage by Category

| Category | Total | Found | Ingredients | Usable Nutrition | Allergen Info | Image | Avg Source Age (days) |
|---|---:|---:|---:|---:|---:|---:|---:|
| `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` | `PLACEHOLDER` |

---

## 3. Manual Audit: Label Agreement with Packaging

Select a stratified subset (e.g., 20–30 found products across categories) and physically compare the product packaging against the retrieved Open Food Facts record.

### Criteria
- **Product identity matches:** Name and brand match the physical pack.
- **Ingredients match:** Ingredients text matches the physical ingredient list without missing sub-ingredients or outdated formulation.
- **Nutrition matches:** Nutrient values and measurement basis (`per 100g` / `per 100ml` / `per serving`) match the nutrition panel on the package.
- **Allergens match:** Declared allergens and "may contain" statements match the physical label.

### Audit Log

| Barcode | Product Name | Identity Match (Y/N) | Ingredients Match (Y/N) | Nutrition & Basis Match (Y/N) | Allergens Match (Y/N) | Notes / Discrepancies |
|---|---|---|---|---|---|---|
| `PLACEHOLDER` | `PLACEHOLDER` | | | | | |

### Label Agreement Summary
- **Products physically audited:** `PLACEHOLDER`
- **Full label agreement (%):** `PLACEHOLDER`
- **Common discrepancies observed:** `PLACEHOLDER`

---

## 4. Conclusions & Submission Priorities
- Categories with lowest coverage / highest discrepancy requiring user submission & review workflows: `PLACEHOLDER`
