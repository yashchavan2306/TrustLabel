# Food Intelligence Platform — Intelligence Methodology

This document records the deterministic, rule-based methodology used by the backend intelligence engines (`rule_version: "1.0"`). Every product analysis is reproducible from the normalized product record and carries explicit `rule_versions`.

---

## 1. Core Principles

1. **Deterministic Rules Only:** Calculations, threshold comparisons, allergen evaluations, processing classifications, comparison diffs, and alternative rankings are executed by deterministic Python rules—never by machine learning or an LLM.
2. **Missing Data Stays `null`:** Missing nutrients, ingredients, or allergen tags are never converted to `0`, `"None"`, or `"safe"`.
3. **Separation of Concerns:** Raw source payloads (`product_sources`), normalized records (`products`), derived general assessments (`product_assessments`), and user-specific personalization remain strictly separated.
4. **No Medical or Safety Claims:** Label-based reports assist understanding and never diagnose, treat, or guarantee safety.

---

## 2. Nutrition Intelligence (`nutrition: "1.0"`)

- Nutrient values always carry explicit units and measurement basis (`100g`, `100ml`, or `serving`).
- Per-serving nutrition is **never** compared against per-100g/100ml thresholds without a documented serving-weight conversion.
- Added sugar is **never** inferred from total sugars.
- Sodium and salt remain distinct fields (`sodium_mg`, `salt_g`); documented conversion notes apply `salt (g) = sodium (g) × 2.5`.
- Configured thresholds carry `source`, `jurisdiction`, `category`, and `version` (currently marked `PLACEHOLDER: verify` pending authoritative FSSAI / WHO validation).

---

## 3. Ingredient Intelligence (`ingredients: "1.0"`)

- Parenthesis- and bracket-aware tokenization handles compound ingredients, percentages, multiple separators (`,`, `;`, `•`, `·`), functional additive groups (e.g., `Emulsifiers (471, 322)`), and spelling variants (`flavour`/`flavor`, `soya`/`soy`).
- Tokens are matched against `ingredients_kb.json` by INS/E code, canonical name, or alias, recording `match_status` and `evidence_source`.
- Unrecognized terms and unbalanced/unparsed text are preserved and surfaced via `unmatched_terms` and lowered `parser_confidence`.

---

## 4. Allergen & Personalization Intelligence (`allergens: "1.0"`)

- Five explicit states per canonical allergen:
  - `contains`: Declared tag and ingredient text agree (or declared while ingredients are unavailable).
  - `may_contain`: Precautionary `traces_tags` only.
  - `not_declared`: Both allergen declaration and ingredients text are available and neither mentions the allergen.
  - `unknown`: Declaration or ingredients text is missing (missing data is never `not_declared`).
  - `conflicting`: Declared tags and ingredient text disagree (e.g., milk declared with no milk ingredient, or `whey` in ingredients without declaration).
- Personalization evaluates user-declared allergies against general findings into `match`, `cannot_confirm` (`unknown`, `conflicting`, `may_contain`), or `no_match_found` (`not_declared`) without altering the general assessment.

---

## 5. Processing Classification (`processing: "1.0"`)

- Evidence-based NOVA-style categories (`unprocessed_or_minimally_processed`, `processed_culinary_ingredients`, `processed`, `ultra_processed`, `insufficient_evidence`).
- Never classified from ingredient count alone. Missing ingredients, low parser confidence (`< 0.5`), or unrecognized non-additive terms yield `insufficient_evidence`.

---

## 6. Product Comparison & Alternatives Ranking

### 6.1 Comparability Criteria (`POST /api/v1/products/compare`)
Products are comparable **only** when:
1. All products share at least one common category (`product.categories` intersection is non-empty).
2. All products report nutrition on the same normalized basis (`100g` with `100g`, or `100ml` with `100ml`). Per-serving or missing-basis products return `comparable: false` with an explicit `reason`.
3. Differences are stated factually per metric without declaring a universal winner, keeping missing values `null` and keeping allergen/ingredient findings separate.

### 6.2 Alternatives Eligibility & Ranking (`GET /api/v1/products/{barcode}/alternatives`)
Candidates from the local product catalog must satisfy **all** eligibility gates before ranking:
1. **Same Category & Basis:** Must share at least one category with the target product and report nutrition on the identical basis (`100g` or `100ml`).
2. **User Allergy & Dietary Constraints (when authenticated):**
   - For every declared user allergy, the candidate's allergen state **must** be `not_declared`. Any candidate with `contains`, `may_contain`, `conflicting`, or `unknown` for a user's allergy is excluded.
   - For declared dietary or ingredient-avoidance preferences, candidates with missing ingredients (`unknown`) or matching avoided terms are excluded.
3. **Transparent Deterministic Ranking (No ML):**
   - Only nutrients present (non-null) on **both** the target and candidate are compared across `sugars_g`, `saturated_fat_g`, `sodium_mg`, `salt_g`, and `energy_kcal`.
   - Candidates must improve at least one nutrient (`candidate < target`) and have more improved nutrients than regressions (`> 15%` increase).
   - Candidates are sorted deterministically by:
     1. Number of improved nutrients (descending)
     2. Total relative nutrient reduction across matched nutrients (descending)
     3. Nutrient completeness count (descending)
     4. Barcode lexicographical order (tie-breaker)
   - Each alternative carries a factual `reason` citing the exact shared category, measured nutrient differences, and any user-constraint checks performed.

---

## 7. AI Explanation Layer (`explanation_service.py`)

- **Strict Grounding:** The optional LLM receives **only** structured deterministic findings and verified product metadata—never raw unvalidated claims.
- **Guardrails:** Responses are post-checked to reject forbidden verdicts (`"safe"`, `"healthy"`, `"unhealthy"`, `"harmful"`, `"allergen-free"`, `"free from"`, medical claims) and verify that existing data gaps are mentioned. Violations automatically fall back to a deterministic plain-language summary.
- **Optional Operation:** When `AI_API_KEY` is unset, deterministic summaries run with full functionality.
- **Cache Isolation:** General explanations are cached by `(barcode, rule_versions)`. Personalized explanations are keyed strictly by `(user_id, barcode, rule_versions, allergy_signature)` and never shared across users.

---

## 8. Known Limitations

1. **Crowd-Sourced Label Lag:** Open Food Facts records may lag behind recent manufacturer reformulations or regional Indian packaging variants.
2. **Placeholder Nutrition Thresholds:** Default thresholds in `nutrition_rules.py` are currently marked `PLACEHOLDER: verify` and must be verified against authoritative FSSAI / WHO references before public launch.
3. **Starter Knowledge Base Coverage:** Unrecognized ingredient terms are surfaced in `unmatched_terms` rather than guessed; parser confidence drops on malformed/unbalanced labels.
4. **OCR Limitations:** OCR extraction (`ocr_service.py`) is error-prone on curved packaging, small print, and decimal points; extracted text is strictly an unverified suggestion requiring human review.
5. **Non-Diagnostic Scope:** This platform summarizes label data for informational clarity; it is not medical advice and never guarantees a product is safe for an individual.

---

## 9. Open Food Facts Attribution & License Compliance

> *Note: The summary below reflects current Open Food Facts Terms of Use and licensing structure as an operational checklist for the project owner. It is not legal advice.*

Open Food Facts separates **database/structured facts** from **product images** under two distinct licenses:

1. **Database License — ODbL (Open Database License) & DbCL:**
   - Covers structured text, nutrition facts, ingredient lists, categories, and tags.
   - **What you must comply with:**
     - Display clear attribution: *"Contains data from Open Food Facts, available under the Open Database License (ODbL)"* with links to `https://world.openfoodfacts.org/` and the ODbL license.
     - Observe **Share-Alike** rules if you create, transform, or publicly redistribute a combined/adapted database derived from Open Food Facts (avoid mixing proprietary databases into an ODbL-derived public database export; user submissions in this platform are kept separate with explicit `source: user_submission` provenance).
2. **Image License — CC-BY-SA (Creative Commons Attribution-ShareAlike):**
   - Covers product photos and packaging images.
   - **What you must comply with:**
     - Attribute photos proximately to where images appear (e.g., *"Photos: CC-BY-SA Open Food Facts contributors"* with a link to the Open Food Facts product page and CC-BY-SA license).
     - Any modified/derivative images distributed by the platform must remain under CC-BY-SA. Do not redistribute images commercially or outside license terms without project-owner review.
3. **API Usage Compliance:**
   - Always send the descriptive `User-Agent` header (`OPEN_FOOD_FACTS_USER_AGENT`), use cache-first lookups (`PRODUCT_CACHE_TTL_SECONDS`) to respect community infrastructure rate limits, and never bulk-scrape the live API.

