# Food Intelligence Platform

## Project README and Technical Blueprint

> A web-first food product intelligence platform that helps people
> understand packaged food products by barcode, inspect ingredients and
> nutrition, review declared allergens, and compare products using
> transparent, evidence-based analysis.

------------------------------------------------------------------------

## 1. Project Overview

### 1.1 What we are building

The platform allows a user to search for or scan a packaged food product
and receive a structured product report containing:

-   Product identity and brand information.
-   Product images where available.
-   Ingredients and normalized ingredient information.
-   Nutrition values with clearly stated measurement basis.
-   Declared allergens and precautionary allergen statements where
    available.
-   Data completeness and source freshness.
-   Transparent nutrition and ingredient findings.
-   Optional personalized observations based on user-declared
    preferences and allergies.
-   Comparisons with similar products in the same category.
-   Plain-language explanations of the findings.

The platform is intended to make packaged-food label information easier
to understand. It must not claim to diagnose, treat, prevent disease, or
guarantee that a product is safe for an individual.

### 1.2 Confirmed technology and data-source decisions

  -----------------------------------------------------------------------
  Area                                Confirmed choice
  ----------------------------------- -----------------------------------
  Website frontend                    React

  Frontend language                   JavaScript (ES6+)

  Frontend build tool                 Vite

  Styling                             Tailwind CSS

  UI components                       shadcn/ui (optional component
                                      system)

  Frontend routing                    React Router

  API communication                   Axios or Fetch

  Server-state caching                TanStack Query

  Backend                             Python + FastAPI

  API validation                      Pydantic

  Product database                    MongoDB

  User and relational data            PostgreSQL

  Authentication                      Supabase Auth (optional,
                                      recommended for managed
                                      authentication)

  Image storage                       Supabase Storage or another
                                      S3-compatible object store

  Product data API                    **Open Food Facts only**

  Analysis                            Python rule-based intelligence
                                      engine

  AI                                  Optional explanation layer, never
                                      the source of truth for
                                      calculations

  Deployment                          Vercel for frontend; Render or
                                      Railway for backend; managed
                                      MongoDB and PostgreSQL
  -----------------------------------------------------------------------

**Data-source constraint:** Open Food Facts is the only external
product-data API in the agreed initial scope. Do not integrate USDA
FoodData Central, GS1, commercial product APIs, or other product-data
APIs unless the project owner explicitly changes this requirement.
Internal knowledge/rule tables may be created and maintained by the
project; they are not additional product APIs.

### 1.3 What the product is not

-   It is not merely a barcode scanner. A barcode normally identifies a
    product; it does not contain the full ingredient or nutrition label.
-   It is not a medical diagnostic tool.
-   It must not present an unverified user submission as verified
    product data.
-   It must not label an ingredient harmful solely because it is
    unfamiliar or has an additive number.
-   It must not treat missing information as zero, absent, safe, or
    allergen-free.
-   It must not use an LLM to invent missing product facts or
    independently calculate a health score.

------------------------------------------------------------------------

## 2. Product Principles

1.  **Evidence before interpretation:** every displayed fact should have
    a source and, where possible, a retrieval or modification timestamp.
2.  **Missing is not negative:** unknown values remain unknown.
3.  **Separate source facts from derived findings:** preserve the source
    record and store analysis outputs separately.
4.  **Explainable rules:** scoring thresholds and classifications must
    be documented, versioned and testable.
5.  **Category-aware comparisons:** compare like with like, using the
    same measurement basis.
6.  **Personalization is separate:** a general product assessment and a
    user-specific compatibility assessment are different outputs.
7.  **Privacy by design:** collect only the user information needed for
    requested personalization.
8.  **Web-first scope:** build the website and API first. A native
    Android application is not part of this confirmed initial website
    scope.

------------------------------------------------------------------------

## 3. User Journey

### 3.1 Main barcode journey

1.  User opens the website.
2.  User scans a barcode using a supported browser camera, or enters the
    barcode manually.
3.  React sends the barcode to the FastAPI backend.
4.  Backend checks the local MongoDB product cache.
5.  If a fresh cached product exists, return it.
6.  If missing or stale, backend requests the product from Open Food
    Facts.
7.  Backend validates and normalizes the returned record.
8.  Backend stores the source data and normalized representation in
    MongoDB.
9.  Backend runs the intelligence pipeline.
10. If the user is authenticated, relevant user preferences/allergies
    are retrieved from PostgreSQL.
11. Backend creates a structured report and optionally generates an AI
    explanation from verified findings.
12. React renders the report.

### 3.2 Product not found journey

1.  Backend reports that the barcode was not found in Open Food Facts.
2.  Website offers manual product submission.
3.  User can provide product details and packaging photographs.
4.  OCR may assist with extracting text, but extracted values must be
    shown for correction.
5.  Submission is marked `pending_review` or `unverified`.
6.  A reviewer checks the evidence and approves or rejects it.
7.  Approved information is stored with provenance and verification
    status.
8.  A user submission must never overwrite trusted source data without
    an auditable review process.

### 3.3 Product comparison journey

1.  User selects two or more products.
2.  Backend verifies that the products have comparable categories and
    usable data.
3.  Nutrients are compared on the same basis, preferably per 100 g or
    per 100 ml.
4.  Ingredient and allergen findings are displayed separately.
5.  Missing values are explicitly shown.
6.  The system explains differences without claiming that one product is
    universally best.

------------------------------------------------------------------------

## 4. System Architecture

``` text
                         USER
                          |
                          v
              REACT + JAVASCRIPT WEBSITE
                 (Vite + Tailwind CSS)
                          |
                    HTTPS / REST
                          |
                          v
                 PYTHON + FASTAPI
                          |
       +------------------+---------------------+
       |                  |                     |
       v                  v                     v
 Product Service   Intelligence Service   User Service
       |                  |                     |
       v                  v                     v
 Open Food Facts    Analysis Modules       PostgreSQL
       |                  |                (profiles,
       v                  v                 preferences,
 MongoDB Cache     Structured Findings      scan history)
       |                  |
       +------------------+
                          |
                          v
                 Report / API Response
                          |
                          v
                   REACT WEBSITE
```

### 4.1 Architectural responsibilities

**React website** - Displays pages, forms, scanner interface and
reports. - Handles client-side navigation and presentation state. -
Calls FastAPI; it never connects directly to databases. - Does not
contain private API keys or database credentials.

**FastAPI backend** - Owns application business logic. - Validates
incoming requests and outgoing response structures. - Orchestrates Open
Food Facts lookups, persistence and analysis. - Enforces authentication,
authorization, rate limits and privacy rules. - Provides one API for all
website features.

**MongoDB** - Stores product records and source payloads. - Handles
flexible product metadata and source-specific fields. - Stores
normalized product records and optional historical snapshots.

**PostgreSQL** - Stores user accounts/identity references, profiles,
preferences, allergies, scan history, assessments, feedback and review
records. - Stores relational information that needs constraints, joins
and transactions.

**Object storage** - Stores uploaded product-label photographs. - Do not
store image binaries directly in MongoDB by default. - Store object
references and metadata in PostgreSQL.

------------------------------------------------------------------------

## 5. Frontend Architecture

### 5.1 Recommended frontend stack

-   React + JavaScript ES6+
-   Vite
-   Tailwind CSS
-   shadcn/ui where useful
-   React Router
-   Axios or Fetch
-   TanStack Query for server-state caching and invalidation
-   Recharts for charts, if charts are needed

TypeScript is not required for the confirmed initial stack. JavaScript
should still use consistent conventions, JSDoc for important contracts
where useful, and validated API response schemas.

### 5.2 Main website pages

  -----------------------------------------------------------------------
  Page                                Purpose
  ----------------------------------- -----------------------------------
  Landing page                        Explain the platform and its
                                      limitations

  Product search                      Search by product name or barcode

  Barcode scanner                     Scan using browser camera where
                                      supported

  Product details                     Show product identity, image,
                                      ingredients and nutrition

  Product analysis                    Show structured findings, warnings
                                      and data quality

  Product comparison                  Compare similar products

  Alternatives                        Show category-based alternatives

  User dashboard                      Show account-level activity and
                                      preferences

  Scan history                        Show previous scans

  Profile/settings                    Manage declared allergies and
                                      dietary preferences

  Product submission                  Submit missing product information

  Admin/reviewer area                 Review submitted product records
  -----------------------------------------------------------------------

### 5.3 Suggested frontend folder structure

``` text
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   ├── product/
│   │   ├── scanner/
│   │   ├── nutrition/
│   │   ├── ingredients/
│   │   ├── allergens/
│   │   ├── comparison/
│   │   └── dashboard/
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Search.jsx
│   │   ├── Scanner.jsx
│   │   ├── ProductDetails.jsx
│   │   ├── ProductAnalysis.jsx
│   │   ├── Compare.jsx
│   │   ├── Alternatives.jsx
│   │   ├── Dashboard.jsx
│   │   ├── History.jsx
│   │   ├── Profile.jsx
│   │   └── SubmitProduct.jsx
│   ├── services/
│   │   ├── api.js
│   │   ├── productService.js
│   │   ├── analysisService.js
│   │   └── userService.js
│   ├── hooks/
│   ├── context/
│   ├── routes/
│   ├── utils/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── package.json
└── vite.config.js
```

### 5.4 Frontend behavior

-   Use TanStack Query for API data and caching.
-   Use local React state for temporary UI state such as open dialogs
    and selected tabs.
-   Keep API calls in `services/`, not scattered through page
    components.
-   Handle loading, empty, not-found, stale-data and API-error states
    explicitly.
-   Display the source and freshness of product information.
-   Display unavailable nutrient fields as "Not available", never as
    zero.
-   Browser barcode scanning requires camera permission and generally a
    secure context (HTTPS or localhost). Provide manual barcode entry as
    a fallback.

------------------------------------------------------------------------

## 6. Backend Architecture

### 6.1 Backend stack

-   Python
-   FastAPI
-   Pydantic
-   PyMongo or Motor-compatible async MongoDB access, selecting a
    currently supported driver approach
-   SQLAlchemy 2.x or SQLModel for PostgreSQL
-   Supabase Auth token verification if Supabase Auth is used
-   HTTPX for asynchronous HTTP requests to Open Food Facts
-   pytest for testing
-   Alembic for PostgreSQL schema migrations if using SQLAlchemy

Avoid mixing synchronous database calls into asynchronous request
handlers in a way that blocks the event loop. Select compatible drivers
and use them consistently.

### 6.2 Suggested backend folder structure

``` text
backend/
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   ├── security.py
│   │   ├── logging.py
│   │   └── exceptions.py
│   ├── api/
│   │   └── v1/
│   │       ├── router.py
│   │       └── endpoints/
│   │           ├── products.py
│   │           ├── scanner.py
│   │           ├── analysis.py
│   │           ├── comparison.py
│   │           ├── recommendations.py
│   │           ├── users.py
│   │           ├── history.py
│   │           ├── submissions.py
│   │           └── admin.py
│   ├── services/
│   │   ├── product_service.py
│   │   ├── openfoodfacts_service.py
│   │   ├── normalization_service.py
│   │   ├── intelligence_service.py
│   │   ├── nutrition_service.py
│   │   ├── ingredient_service.py
│   │   ├── allergen_service.py
│   │   ├── processing_service.py
│   │   ├── scoring_service.py
│   │   ├── personalization_service.py
│   │   ├── recommendation_service.py
│   │   ├── ocr_service.py
│   │   └── explanation_service.py
│   ├── intelligence/
│   │   ├── nutrition_rules.py
│   │   ├── ingredient_rules.py
│   │   ├── allergen_rules.py
│   │   ├── processing_rules.py
│   │   ├── scoring.py
│   │   ├── knowledge_base/
│   │   └── rule_versions.py
│   ├── database/
│   │   ├── mongodb.py
│   │   ├── postgres.py
│   │   └── storage.py
│   ├── repositories/
│   │   ├── product_repository.py
│   │   ├── user_repository.py
│   │   ├── history_repository.py
│   │   └── submission_repository.py
│   ├── models/
│   └── schemas/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── scripts/
├── requirements.txt
├── .env.example
├── Dockerfile
└── README.md
```

### 6.3 Module responsibilities

  -----------------------------------------------------------------------
  Module                              Responsibility
  ----------------------------------- -----------------------------------
  `products.py`                       Product search and retrieval
                                      endpoints

  `scanner.py`                        Barcode scan requests

  `openfoodfacts_service.py`          Open Food Facts API communication

  `normalization_service.py`          Convert source data into internal
                                      schema

  `nutrition_service.py`              Nutrient interpretation

  `ingredient_service.py`             Ingredient parsing and matching

  `allergen_service.py`               Match declared allergens against
                                      user declarations

  `processing_service.py`             Apply a documented
                                      processing-classification framework
                                      where evidence permits

  `scoring_service.py`                Calculate documented, versioned
                                      assessments

  `personalization_service.py`        Evaluate declared user preferences

  `recommendation_service.py`         Find and rank comparable products

  `ocr_service.py`                    Extract text from submitted
                                      packaging images

  `explanation_service.py`            Optional LLM explanation grounded
                                      in structured findings

  `intelligence_service.py`           Orchestrate all analysis modules
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 7. Open Food Facts Integration

**Open Food Facts is the only external product-data API in the initial
project scope.**

### 7.1 Barcode concept

A barcode normally encodes a product identifier such as an EAN/GTIN. It
does not itself encode the product's full ingredients, nutrition facts
or health rating.

The application: 1. Decodes the barcode in the browser. 2. Sends the
identifier to FastAPI. 3. FastAPI checks MongoDB. 4. If required,
FastAPI retrieves the product from Open Food Facts. 5. The backend
normalizes and stores the record. 6. The intelligence engine processes
the available information.

### 7.2 API integration

Use the official Open Food Facts product API documentation to confirm
the current endpoint, version, fields, request limits and usage
requirements before implementation.

A commonly used product lookup pattern is:

``` text
GET https://world.openfoodfacts.org/api/v3/product/{barcode}.json
```

Request only fields needed by the application, for example:

``` text
code
product_name
brands
categories_tags
ingredients_text
ingredients_tags
nutriments
allergens_tags
traces_tags
additives_tags
image_front_url
image_ingredients_url
image_nutrition_url
countries_tags
last_modified_t
```

The exact available fields can vary by record and API version. Treat
every field as optional.

Send a meaningful application `User-Agent` with contact information as
required by Open Food Facts usage guidance. Respect rate limits, caching
guidance, attribution requirements and the database/image licensing
terms. Review the current Open Food Facts terms and licenses before
commercial redistribution or reuse of data and images.

### 7.3 Product retrieval and caching

Use cache-first lookup:

``` python
async def get_product(barcode):
    product = await product_repository.get(barcode)

    if product and not product_is_stale(product):
        return product

    source_product = await openfoodfacts_service.fetch(barcode)

    if source_product:
        normalized = normalize_product(source_product)
        await product_repository.upsert(normalized)
        return normalized

    if product:
        return product  # Return stale data with a freshness warning.

    return None
```

Production implementation must additionally handle: - Invalid barcode
values. - Open Food Facts not-found responses. - HTTP timeouts and
transient failures. - Rate limiting and backoff. - Source schema
changes. - Duplicate concurrent requests for the same barcode. - Stale
cache behavior. - Source timestamps and provenance. - Negative caching
for not-found products, with an appropriate expiry. - Retries that do
not overload the source API.

Do not call Open Food Facts on every scan. Use a configurable freshness
policy and refresh product records when needed.

### 7.4 Bulk data

Do not initially download the entire global product database. First test
a representative sample of Indian packaged products using individual
barcode lookups and measure coverage. If a bulk import becomes
necessary, use the current official Open Food Facts export documentation
and comply with its licensing and update requirements. Country tags may
be incomplete, so filtering only on an India country tag can miss
products sold in India.

### 7.5 Data-source provenance

For every imported product, retain: - Source name: `open_food_facts`. -
Source product code. - Retrieval timestamp. - Source last-modified
timestamp, when supplied. - Source URL or API reference where
appropriate. - Raw source payload or a versioned snapshot. -
Normalization schema version. - Data verification status. - Any user
corrections and reviewer history separately.

Do not overwrite the original source facts with derived assessments.

------------------------------------------------------------------------

## 8. Database Design

The initial design uses MongoDB for product records and PostgreSQL for
user and relational records.

This is a deliberate two-database architecture. It is valid, but it adds
operational complexity and cross-database orchestration. FastAPI owns
that orchestration. The databases do not directly join to one another.

### 8.1 MongoDB database

Database: `food_intelligence`

Suggested collections:

  -----------------------------------------------------------------------
  Collection                          Purpose
  ----------------------------------- -----------------------------------
  `products`                          Normalized product records

  `product_sources`                   Source-specific raw product
                                      payloads and provenance

  `product_snapshots`                 Historical source versions when
                                      required

  `ingredient_reference`              Ingredient names, aliases and
                                      classifications

  `additive_reference`                Additive identifiers, aliases and
                                      functions

  `product_submissions`               Optional submission data if
                                      document workflow is preferred
  -----------------------------------------------------------------------

Use a stable product identifier such as a validated barcode/GTIN as the
document key where possible. Validate barcode format and account for
packaging variants and imperfect source identifiers. Do not assume every
product identifier is globally clean.

### 8.2 Example MongoDB product document

``` json
{
  "_id": "8901234567890",
  "identity": {
    "product_name": "Example Breakfast Cereal",
    "brands": ["Example Brand"],
    "categories": ["Breakfast cereals"]
  },
  "ingredients": {
    "source_text": "Whole grain oats, sugar, salt",
    "normalized": [
      {"name": "Whole grain oats"},
      {"name": "Sugar"},
      {"name": "Salt"}
    ]
  },
  "nutrition": {
    "basis": "100g",
    "energy_kcal": 380,
    "sugars_g": 12,
    "fat_g": 6,
    "saturated_fat_g": 1.5,
    "protein_g": 10,
    "sodium_mg": 320
  },
  "allergens": {
    "declared": [],
    "traces": [],
    "unknown": true
  },
  "source": {
    "name": "open_food_facts",
    "product_code": "8901234567890",
    "last_modified": null,
    "fetched_at": "ISO-8601 timestamp"
  },
  "data_quality": {
    "verification_status": "source_record",
    "missing_fields": []
  },
  "schema_version": "1.0"
}
```

This is an illustrative internal schema. Actual values must be mapped
from source data, not copied from this example. Missing values must be
represented as null/unknown, not fabricated zeroes.

### 8.3 PostgreSQL tables

Suggested tables:

**`users`** - `id` - `auth_user_id` - `created_at` - `updated_at`

**`user_profiles`** - `user_id` - `display_name` - `dietary_goal` -
`created_at` - `updated_at`

**`allergen_reference`** - `id` - `canonical_name` - `aliases` -
`reference_notes`

**`user_allergies`** - `id` - `user_id` - `allergen_id` - `created_at`

**`dietary_preferences`** - `id` - `user_id` - `preference_type` -
`preference_value`

**`scan_history`** - `id` - `user_id` - `barcode` - `scanned_at` -
`product_name_snapshot` (optional display snapshot)

**`product_assessments`** - `id` - `user_id` (nullable for general
assessment) - `barcode` - `assessment_json` - `rule_version` -
`created_at`

**`product_submissions`** - `id` - `submitted_by` - `barcode` -
`submission_status` - `submitted_at` - `reviewed_by` - `reviewed_at`

**`submission_images`** - `id` - `submission_id` - `storage_path` -
`image_type` - `created_at`

**`verification_records`** - `id` - `submission_id` - `reviewer_id` -
`decision` - `notes` - `created_at`

**`product_feedback`** - `id` - `user_id` - `barcode` -
`feedback_type` - `message` - `created_at`

Use foreign keys, unique constraints and indexes. Reference the Supabase
Auth user ID rather than storing passwords or duplicating authentication
credentials.

### 8.4 Cross-database relationship

Use the product barcode as the shared lookup key where valid:

``` text
PostgreSQL scan_history.barcode
                 |
                 | barcode
                 v
MongoDB products._id
```

FastAPI retrieves the user's history from PostgreSQL and product details
from MongoDB. Avoid application code that assumes cross-database
transactions exist. Design workflows to tolerate partial failures and
use idempotent writes.

------------------------------------------------------------------------

## 9. Intelligence System Design

The intelligence system is the platform's core differentiator. It
converts source product data into structured, explainable findings.

### 9.1 Recommended hybrid architecture

Use: - Deterministic Python rules for calculations and classification. -
A maintained knowledge base for ingredient, additive and allergen
references. - Personalization logic based on user-declared
preferences. - An optional LLM only to explain structured results in
plain language.

Do not make the LLM the authority for nutritional calculations, allergen
safety or product scoring.

### 9.2 Intelligence pipeline

``` text
Open Food Facts product record
              |
              v
       Data normalization
              |
              v
       Data quality checks
              |
      +-------+--------+---------+
      |       |        |         |
      v       v        v         v
  Nutrition Ingredient Allergen Processing
   engine    engine    engine    engine
      |       |        |         |
      +-------+--------+---------+
              |
              v
        Scoring engine
              |
              v
      Personalization engine
              |
       +------+------+
       |             |
       v             v
 Recommendations  Structured findings
       |             |
       +------+------+
              |
              v
       AI explanation layer
              |
              v
        Product report
```

### 9.3 Data normalization engine

Responsibilities: - Standardize field names. - Convert units safely. -
Normalize ingredient strings. - Parse source tags. - Validate numeric
ranges and data types. - Track missing fields. - Preserve source
provenance. - Identify conflicting values.

Do not silently convert values with incompatible units. Keep the
original value and unit for auditability.

### 9.4 Nutrition intelligence engine

Inputs may include: - Energy. - Total carbohydrates. - Total sugars. -
Added sugars, if actually available. - Total fat. - Saturated fat. -
Trans fat. - Sodium or salt. - Protein. - Fibre.

Outputs: - Nutrient values with units and basis. - Configured threshold
comparisons. - Category-specific observations where a defensible rule
exists. - Missing-value warnings. - Reference and rule version.

Important: - Do not infer added sugar from total sugar. - Do not compare
per-serving data with per-100-g data without conversion. - Keep sodium
and salt distinct, converting only with a documented formula. - Do not
interpret missing nutrients as zero. - Thresholds must have a source,
jurisdiction, category and version.

### 9.5 Ingredient intelligence engine

Responsibilities: 1. Segment ingredient text. 2. Match ingredient names
and aliases. 3. Identify additive codes where explicitly available or
reliably parsed. 4. Identify allergen-related ingredients. 5. Interpret
ingredient functions using a maintained reference. 6. Preserve
unrecognized terms for review. 7. Track parser confidence and unresolved
text.

Ingredient parsing is difficult because labels can contain nested
parentheses, compound ingredients, multiple languages, spelling variants
and inconsistent formatting. Do not assume a simple comma split is
production-ready.

Example normalized record:

``` json
{
  "name": "Lecithins",
  "aliases": ["Lecithin"],
  "ins_code": "322",
  "function": "Emulsifier",
  "match_status": "reference_match",
  "evidence_source": "internal_reference"
}
```

Do not call an ingredient harmful solely because it is an additive or
unfamiliar.

### 9.6 Allergen intelligence engine

Keep these states separate: - `contains` - `may_contain` -
`not_declared` - `unknown` - `conflicting`

Match source allergen declarations and ingredient aliases against
user-declared allergies. Preserve the evidence that caused a match.

A missing allergen declaration is not proof of absence. The app must not
guarantee safety for people with serious allergies.

### 9.7 Processing classification engine

A documented framework such as NOVA may be considered if the necessary
evidence is available. Use: - Ingredient list. - Ingredient functions. -
Product formulation clues. - Category information. - Explicit
classification criteria.

Return `unknown` or `insufficient_evidence` when data is incomplete. Do
not infer a definitive classification from an ingredient count alone.

### 9.8 Scoring engine

Initially show individual findings rather than a single universal health
score.

If a composite score is introduced later: - Publish its methodology. -
Use relevant food-category rules. - Version every scoring rule. - Test
on representative products. - Explain how missing data affects the
result. - Keep allergen warnings separate from the general nutrition
score. - Do not imply clinical or medical validation unless it has
actually been obtained.

Illustrative assessment shape:

``` json
{
  "general_assessment": {
    "score": null,
    "status": "not_scored",
    "rule_version": "1.0"
  },
  "data_quality": {
    "status": "partial",
    "missing_fields": ["added_sugars"]
  },
  "findings": [
    {
      "category": "nutrition",
      "field": "sugars",
      "value": 12,
      "unit": "g/100g",
      "status": "rule_result"
    }
  ]
}
```

The example deliberately leaves the score null until a validated
methodology exists.

### 9.9 Personalization engine

Uses only user-declared information such as: - Allergies. -
Vegetarian/vegan or other dietary preferences. - Selected nutrition
goals. - Optional serving preferences.

Produce a separate personal compatibility result. A product's general
assessment must not be rewritten because one user has a specific
allergy.

### 9.10 Recommendation engine

Initial implementation: 1. Identify the scanned product category. 2.
Retrieve products in the same category from MongoDB. 3. Filter for
comparable product types. 4. Compare values on the same measurement
basis. 5. Apply user-declared constraints carefully. 6. Rank using
transparent, documented criteria. 7. Explain why each alternative
appears.

Do not use machine learning until sufficient high-quality data and a
clear evaluation target exist.

### 9.11 AI explanation layer

The LLM receives only structured, verified findings and relevant source
facts.

It can: - Explain nutrition findings. - Explain ingredient names. -
Summarize product comparisons. - Explain why a warning appeared. -
Answer questions grounded in the product report.

It must not: - Invent missing values. - Infer that a product is
allergen-free. - Change scores. - Make unsupported medical claims. -
Treat an uncertain ingredient match as confirmed. - Conceal uncertainty
or data gaps.

Cache explanations carefully. User-specific explanations must not leak
personal information between users.

------------------------------------------------------------------------

## 10. Product Intelligence Orchestrator

Create one service that coordinates the individual analysis modules.
Keep each module independently testable.

Suggested flow:

``` python
async def analyze_product(product, user_profile=None):
    normalized = normalize_product(product)

    quality = assess_data_quality(normalized)

    nutrition = analyze_nutrition(normalized)
    ingredients = analyze_ingredients(normalized)
    allergens = analyze_allergens(normalized)
    processing = analyze_processing(normalized)

    assessment = calculate_assessment(
        nutrition=nutrition,
        ingredients=ingredients,
        processing=processing,
        data_quality=quality
    )

    personalization = None
    if user_profile:
        personalization = personalize_product(
            product=normalized,
            user_profile=user_profile,
            nutrition=nutrition,
            ingredients=ingredients,
            allergens=allergens
        )

    return {
        "nutrition": nutrition,
        "ingredients": ingredients,
        "allergens": allergens,
        "processing": processing,
        "data_quality": quality,
        "assessment": assessment,
        "personalization": personalization
    }
```

This is architectural pseudocode. Define Pydantic input/output models
and test each module before using it in production.

------------------------------------------------------------------------

## 11. API Design

Base URL:

``` text
https://api.yourdomain.com/api/v1
```

Suggested endpoints:

  ------------------------------------------------------------------------------------
  Method                  Endpoint                             Purpose
  ----------------------- ------------------------------------ -----------------------
  GET                     `/health`                            Health check

  POST                    `/scanner/scan`                      Lookup a barcode and
                                                               return analysis

  GET                     `/products/{barcode}`                Get product details

  GET                     `/products/search?q=`                Search local product
                                                               catalogue

  GET                     `/products/{barcode}/analysis`       Retrieve analysis

  POST                    `/products/compare`                  Compare products

  GET                     `/products/{barcode}/alternatives`   Find comparable
                                                               alternatives

  GET                     `/users/me`                          Get current user
                                                               profile

  PUT                     `/users/me`                          Update profile

  GET                     `/users/me/allergies`                Get declared allergies

  POST                    `/users/me/allergies`                Add an allergy

  DELETE                  `/users/me/allergies/{id}`           Remove an allergy

  GET                     `/users/me/history`                  Get scan history

  POST                    `/submissions`                       Submit a missing
                                                               product

  POST                    `/submissions/{id}/images`           Upload product
                                                               photographs

  GET                     `/admin/submissions`                 List submissions for
                                                               review

  PATCH                   `/admin/submissions/{id}`            Review submission
  ------------------------------------------------------------------------------------

### Example scan request

``` http
POST /api/v1/scanner/scan
Content-Type: application/json
Authorization: Bearer <access_token>
```

``` json
{
  "barcode": "8901234567890"
}
```

Illustrative response:

``` json
{
  "status": "found",
  "product": {
    "barcode": "8901234567890",
    "name": "Example Breakfast Cereal",
    "brand": "Example Brand"
  },
  "source": {
    "name": "open_food_facts",
    "fetched_at": "ISO-8601 timestamp"
  },
  "data_quality": {
    "status": "partial",
    "ingredients_available": true,
    "nutrition_available": true,
    "allergens_available": false
  },
  "analysis": {
    "nutrition": {},
    "ingredients": {},
    "allergens": {},
    "processing": {},
    "assessment": {},
    "personalization": null
  }
}
```

Use consistent response schemas for found, not-found, stale, partial and
failed lookup cases. Do not return an HTTP 200 response for every kind
of failure.

------------------------------------------------------------------------

## 12. OCR and Missing Product Submission

OCR is an optional later feature, not a substitute for source
verification.

Suggested flow:

``` text
Product not found
       |
       v
User uploads packaging photos
       |
       v
Store images in object storage
       |
       v
OCR extracts label text
       |
       v
User reviews and corrects extracted fields
       |
       v
Validate barcode, units and required fields
       |
       v
Mark submission pending review
       |
       v
Authorized reviewer checks evidence
       |
       v
Approve / Reject / Request correction
       |
       v
Approved record enters product catalogue
```

OCR errors are common with decimal points, units, small print and
multilingual labels. Always retain the original image and extracted text
for audit.

------------------------------------------------------------------------

## 13. Authentication, Security and Privacy

Recommended authentication: - Supabase Auth for signup, login, password
reset and token issuance. - FastAPI validates access tokens on protected
routes. - Store the Supabase Auth user ID in the application's `users`
table. - Never store raw passwords.

Security requirements: - HTTPS everywhere. - Pydantic validation on
requests. - Environment variables/secrets for credentials. - No database
credentials in React. - Ownership checks for history, profiles and
submissions. - Rate limiting on scan, search, OCR and AI endpoints. -
Restrict file type and upload size. - Validate image uploads. - Use
PostgreSQL Row Level Security where appropriate. - Keep admin operations
auditable. - Minimize collection of sensitive allergy and preference
information. - Avoid logging access tokens or sensitive user data.

------------------------------------------------------------------------

## 14. Deployment Architecture

Initial deployment:

  Component            Suggested service
  -------------------- -------------------
  React/Vite website   Vercel
  FastAPI backend      Render or Railway
  MongoDB              MongoDB Atlas
  PostgreSQL           Supabase
  Authentication       Supabase Auth
  Image storage        Supabase Storage

Initial deployment should be a modular monolith: one FastAPI application
with clearly separated modules. Do not begin with microservices or
Kubernetes.

Later, add only when justified: - Redis for caching and rate limiting. -
Background workers for OCR and bulk imports. - Scheduled product
refresh. - Monitoring and error tracking. - Queue-based processing for
long-running tasks.

------------------------------------------------------------------------

## 15. Testing and Quality Assurance

### 15.1 Product data coverage experiment

Before building a sophisticated scoring system, test 100--200 real
packaged products across Indian brands and categories.

Measure:

  Metric                       Measurement
  ---------------------------- -------------------------------------------------
  Barcode lookup success       Percentage of tested products found
  Ingredient availability      Percentage with ingredient text
  Nutrition completeness       Percentage with usable nutrition values
  Allergen availability        Percentage with useful allergen information
  Product image availability   Percentage with usable images
  Label agreement              Percentage matching physical packaging
  Freshness                    Age of source record
  Parsing success              Percentage of ingredient lists parsed correctly

This experiment determines whether the data source is sufficient for the
initial use cases and where user submissions are needed.

### 15.2 Backend tests

-   Barcode validation.
-   Open Food Facts not-found response.
-   API timeout and rate-limit behavior.
-   Source response normalization.
-   Missing nutrient values.
-   Unit conversion.
-   Ingredient parser edge cases.
-   Allergen state handling.
-   Stale cache behavior.
-   Database failure handling.
-   Authentication and authorization.
-   Rule-version regression tests.

### 15.3 Intelligence tests

Create a manually reviewed test dataset of products with: - Original
packaging photographs or label evidence. - Expected ingredient
extraction. - Expected nutrient values and units. - Expected allergen
matches. - Known unknown/missing fields. - Expected rule outputs.

Track false positives and false negatives, especially for allergen
detection. Never evaluate only overall accuracy; a missed allergen
warning is more consequential than an ordinary ingredient-name mismatch.

### 15.4 Frontend tests

-   Loading state.
-   Product not found.
-   Partial product data.
-   Stale product.
-   Camera permission denied.
-   Manual barcode fallback.
-   API unavailable.
-   User not logged in.
-   Product comparison with missing fields.
-   Mobile-responsive layouts.

------------------------------------------------------------------------

## 16. Development Roadmap

Build in this order. Do not develop all features simultaneously.

### Phase 1 --- Foundation

-   Create React + Vite project.
-   Create FastAPI project.
-   Connect MongoDB and PostgreSQL.
-   Configure environment variables.
-   Define API response schemas.
-   Add basic health endpoint.

**Milestone:** Website successfully communicates with FastAPI.

### Phase 2 --- Open Food Facts integration

-   Implement barcode lookup.
-   Build source response normalization.
-   Store products in MongoDB.
-   Add cache freshness policy.
-   Handle not-found, stale and API-failure cases.
-   Build product details page.

**Milestone:** User can enter a barcode and see retrieved product
information.

### Phase 3 --- Data quality and intelligence

-   Build data completeness assessment.
-   Build nutrition analysis.
-   Build ingredient parsing and reference matching.
-   Build allergen matching.
-   Add unit tests and rule versions.

**Milestone:** Product report displays transparent, testable findings.

### Phase 4 --- Accounts and personalization

-   Add Supabase Auth.
-   Create profiles and declared preferences.
-   Add allergy management.
-   Add scan history.
-   Add personalized observations.

**Milestone:** Authenticated users can see their own scan history and
personalized findings.

### Phase 5 --- Comparison and alternatives

-   Add category-based product search.
-   Build product comparison.
-   Implement comparable-product ranking.
-   Explain differences.

**Milestone:** Users can compare products on a consistent basis.

### Phase 6 --- Submission and OCR

-   Add product submissions.
-   Add image storage.
-   Add OCR extraction.
-   Add user correction.
-   Add admin review and audit trail.

**Milestone:** Users can submit missing products through a controlled
verification workflow.

### Phase 7 --- AI explanations and production hardening

-   Add grounded AI explanations if useful.
-   Add monitoring and error tracking.
-   Add rate limiting.
-   Perform security testing.
-   Evaluate data quality and intelligence outputs.
-   Deploy production version.

**Milestone:** Reliable public release with documented limitations.

------------------------------------------------------------------------

## 17. Initial Repository and Setup

Suggested monorepo:

``` text
food-intelligence/
├── frontend/
├── backend/
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   ├── intelligence-methodology.md
│   └── api-contracts.md
├── .gitignore
└── README.md
```

### Frontend setup

``` bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install react-router-dom axios @tanstack/react-query
npm install recharts
```

Configure Tailwind CSS and shadcn/ui according to their current official
installation instructions.

### Backend setup

``` bash
mkdir backend
cd backend

python -m venv .venv
source .venv/bin/activate

pip install fastapi uvicorn[standard] pydantic-settings
pip install httpx pymongo sqlalchemy psycopg[binary]
pip install python-dotenv pytest
```

Add only the dependencies actually used. Choose and configure a
supported async database-driver approach before implementing
asynchronous repository methods.

### Example environment file

`backend/.env.example`

``` env
APP_ENV=development
API_PREFIX=/api/v1

MONGODB_URI=
MONGODB_DATABASE=food_intelligence

POSTGRES_DATABASE_URL=

SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_JWT_SECRET=

OPEN_FOOD_FACTS_USER_AGENT=FoodIntelligence/1.0 (contact@example.com)

AI_API_KEY=
```

The AI key is optional. Do not commit `.env` files or secrets to Git.
Supabase token verification should use the current supported
verification method for the project's configured JWT/signing-key setup;
do not assume a legacy shared JWT secret is always available.

------------------------------------------------------------------------

## 18. Important Product and Engineering Decisions

1.  **One backend:** React calls FastAPI. FastAPI owns all database and
    external API access.
2.  **Only Open Food Facts for external product data:** do not silently
    add other product APIs.
3.  **MongoDB for product records, PostgreSQL for users:** FastAPI
    coordinates them.
4.  **Cache-first barcode lookup:** avoid unnecessary repeated source
    requests.
5.  **Keep raw and normalized data separate:** preserve source facts and
    provenance.
6.  **Keep analysis separate from product storage:** assessments can be
    recalculated when rules change.
7.  **Version the rules:** every assessment should identify the
    methodology version.
8.  **Keep unknowns explicit:** never manufacture missing nutrition or
    allergen information.
9.  **Separate general and personalized findings:** a user's allergy
    does not change the general product facts.
10. **AI explains; rules calculate:** deterministic logic owns scores,
    matching and warnings.
11. **Start with a modular monolith:** do not add microservices
    prematurely.
12. **Validate Indian product coverage early:** the dataset is a major
    project risk.
13. **Review Open Food Facts licensing:** database and image licenses
    can differ. Attribution, share-alike and commercial-use implications
    need review before redistributing data or images.
14. **Do not overclaim:** the platform provides information and
    assessments, not a guarantee of food safety or medical advice.

------------------------------------------------------------------------

## 19. First Release: Definition of Done

The first usable release should allow a user to:

-   Open the React website.
-   Enter a barcode manually.
-   Retrieve a product from Open Food Facts.
-   See product identity and available images.
-   See ingredients and nutrition with correct units and basis.
-   See which information is missing.
-   See the source and freshness of the record.
-   Receive basic rule-based nutrition and ingredient findings.
-   See declared allergen information without false safety assurances.
-   Understand why each finding appeared.
-   Handle not-found and API-failure cases gracefully.

Authentication, advanced personalization, OCR, AI explanations,
recommendations and elaborate scoring can be added after this core
workflow is reliable.

------------------------------------------------------------------------

## 20. Immediate Next Steps

The first implementation sprint should be:

1.  Create the monorepo and Git repository.
2.  Scaffold React + Vite.
3.  Scaffold FastAPI.
4.  Configure MongoDB and PostgreSQL connections.
5.  Implement `GET /health`.
6.  Implement the Open Food Facts barcode lookup service.
7.  Define the internal product schema and normalization tests.
8.  Implement cache-first product retrieval.
9.  Build the product details page.
10. Test against real Indian packaged-food barcodes and record coverage.

**The first engineering milestone is not an AI score. It is a reliable
pipeline from barcode → Open Food Facts → normalized product record →
MongoDB → React product page.**

Once that pipeline is correct, build the intelligence engines on top of
it.

------------------------------------------------------------------------

## 21. Reference Documentation

Use official documentation as the source of truth during implementation
because API versions, limits and platform setup instructions can change.

-   Open Food Facts API documentation:
    https://openfoodfacts.github.io/openfoodfacts-server/api/
-   Open Food Facts data and licensing information:
    https://world.openfoodfacts.org/terms-of-use
-   Open Food Facts project: https://world.openfoodfacts.org/
-   React documentation: https://react.dev/
-   Vite documentation: https://vite.dev/
-   FastAPI documentation: https://fastapi.tiangolo.com/
-   Pydantic documentation: https://docs.pydantic.dev/
-   MongoDB documentation: https://www.mongodb.com/docs/
-   PostgreSQL documentation: https://www.postgresql.org/docs/
-   Supabase documentation: https://supabase.com/docs
-   TanStack Query documentation: https://tanstack.com/query/latest
-   Tailwind CSS documentation: https://tailwindcss.com/docs

Always verify current Open Food Facts API usage requirements, rate
limits, fields, attribution and licensing before deploying.

------------------------------------------------------------------------

## Final Architecture Summary

**React + JavaScript + Vite** is the website.

**Python + FastAPI** is the central backend.

**MongoDB** stores product information sourced from Open Food Facts.

**PostgreSQL** stores users, preferences, allergies, scan history and
review records.

**Open Food Facts is the only external product-data API in the initial
scope.**

**The intelligence system** consists of normalization, data quality,
nutrition, ingredient, allergen, processing, scoring, personalization
and recommendation modules.

**AI is an optional explanation layer, not the authority for product
facts or safety decisions.**

Build the reliable barcode-to-product pipeline first, validate Indian
product coverage, and then expand the intelligence layer.
