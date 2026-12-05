# Food Intelligence Platform — API Contract

> **Base Path:** `/api/v1`  
> **Source of Truth:** This file defines the contract between the FastAPI backend and React frontend. Both tracks build and test against these exact schemas, status codes, and error envelopes.

---

## 1. Conventions

### 1.1 Unknown vs. Absent Values (`null` Representation)
- Missing or unknown data is **always** `null`.
- **Never** convert unknown or missing values to `0`, `""`, `"None"`, `"N/A"`, or omit the field.
- If a list is unknown, use `[]` accompanied by an explicit flag (e.g., `allergens.unknown: true`).
- A missing allergen declaration is **never** proof of absence (`not_declared` or `unknown`, never "safe").

### 1.2 Nutrition Representation
- Nutrient fields explicitly state their unit in the key name (e.g., `energy_kcal`, `sugars_g`, `sodium_mg`, `salt_g`).
- Every nutrition object must specify a measurement `basis`: `"100g"`, `"100ml"`, `"serving"`, or `null`.
- Per-serving and per-100g values must never be mixed without explicit conversion.

### 1.3 Allergen and Personalization States
- **Product Allergen Findings States:**
  - `"contains"`: Explicitly declared as containing the allergen or confirmed via ingredient identification.
  - `"may_contain"`: Declared as precautionary (e.g., "may contain traces of...").
  - `"not_declared"`: Product has declared allergens list, but this allergen is not listed.
  - `"unknown"`: Product lacks allergen declarations or label is unverified.
  - `"conflicting"`: Discrepancy between declared tags and parsed ingredients.
- **Personalized Finding Results:**
  - `"match"`: Confirmed match with user's declared allergy.
  - `"cannot_confirm"`: Incomplete or conflicting product data prevents confirmation.
  - `"no_match_found"`: No evidence of allergen in available data (never guarantees product is safe).

### 1.4 Assessment and Rule Versioning
- Until a published, validated scoring methodology exists, product assessment is strictly:
  `{ "score": null, "status": "not_scored", "rule_version": "1.0" }`.
- AI explains structured findings; it never calculates scores, detects allergens, or asserts product safety.
- Every analysis payload reports the deterministic engine rule versions used (`rule_versions`).

### 1.5 Pagination
Paginated list endpoints return an envelope containing:
```json
{
  "items": [],
  "page": 1,
  "page_size": 20,
  "total": 0
}
```

### 1.6 Standard Error Shape
All non-2xx responses **must** return this unified error envelope:
```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": null
  }
}
```

#### Standard Error Codes & HTTP Status Mappings:
| Error Code | HTTP Status | Description |
|---|---|---|
| `invalid_barcode` | `422 Unprocessable Entity` | Barcode format fails validation (digits, length, checksum). |
| `validation_error` | `422 Unprocessable Entity` | Request payload fails Pydantic schema validation. |
| `product_not_found` | `404 Not Found` | Barcode is valid but not present in database or Open Food Facts. |
| `unauthorized` | `401 Unauthorized` | Missing or invalid Supabase Bearer token. |
| `forbidden` | `403 Forbidden` | Authenticated user lacks required permission or admin role. |
| `rate_limited` | `429 Too Many Requests` | Client or upstream rate limit exceeded. |
| `source_unavailable` | `502 Bad Gateway` | Upstream Open Food Facts API is down or timed out. |

---

## 2. System Endpoints

### 2.1 Health Check
- **Method:** `GET`
- **Path:** `/api/v1/health`
- **Auth:** None (Public)
- **Request:** None

#### Response (200 OK)
```json
{
  "status": "ok",
  "app_env": "development",
  "version": "0.1.0",
  "databases": {
    "mongodb": "ok",
    "postgres": "ok"
  }
}
```

#### Error Codes:
- `500`: `server_error` (if essential startup components fail)

---

## 3. Product & Scanner Endpoints

### 3.1 Get Product Details
Retrieve normalized product information by barcode. Returns fresh or cached data.

- **Method:** `GET`
- **Path:** `/api/v1/products/{barcode}`
- **Auth:** None (Public)
- **Request:** None (Path parameter: `barcode`)

#### Response (200 OK)
```json
{
  "status": "found",
  "freshness_warning": null,
  "product": {
    "barcode": "8901234567890",
    "name": "Whole Grain Breakfast Flakes",
    "brand": "Morning Harvest",
    "categories": ["Breakfast cereals", "Flakes"],
    "image_url": "https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg",
    "ingredients": {
      "source_text": "Whole grain wheat (85%), sugar, salt, barley malt extract",
      "normalized": [
        {
          "name": "Whole grain wheat",
          "match_status": "reference_match",
          "function": null,
          "ins_code": null
        },
        {
          "name": "Sugar",
          "match_status": "reference_match",
          "function": "Sweetener",
          "ins_code": null
        },
        {
          "name": "Salt",
          "match_status": "reference_match",
          "function": "Seasoning",
          "ins_code": null
        },
        {
          "name": "Barley malt extract",
          "match_status": "reference_match",
          "function": "Flavoring",
          "ins_code": null
        }
      ]
    },
    "nutrition": {
      "basis": "100g",
      "energy_kcal": 365.0,
      "carbohydrates_g": 75.0,
      "sugars_g": 14.0,
      "fat_g": 2.5,
      "saturated_fat_g": 0.5,
      "protein_g": 9.0,
      "fibre_g": 10.0,
      "sodium_mg": 380.0,
      "salt_g": 0.95
    },
    "allergens": {
      "declared": ["en:gluten"],
      "traces": ["en:milk", "en:nuts"],
      "unknown": false
    }
  },
  "source": {
    "name": "open_food_facts",
    "fetched_at": "2026-11-28T12:00:00Z",
    "last_modified": "2026-11-20T08:30:00Z"
  },
  "data_quality": {
    "status": "complete",
    "missing_fields": []
  }
}
```

#### Error Codes:
- `422`: `invalid_barcode`
- `404`: `product_not_found`
- `429`: `rate_limited`
- `502`: `source_unavailable`

---

### 3.2 Scan Barcode (Product + Analysis)
Lookup a barcode, normalize the product, generate intelligence analysis, and optionally compute personalized findings for authenticated users.

- **Method:** `POST`
- **Path:** `/api/v1/scanner/scan`
- **Auth:** Optional (`Bearer <access_token>`). When provided, returns user-tailored `analysis.personalization`.
- **Request Body:**
```json
{
  "barcode": "8901234567890"
}
```

#### Response (200 OK)
Returns product information (identical structure to `GET /products/{barcode}`) combined with the full `"analysis"` block:
```json
{
  "status": "found",
  "freshness_warning": null,
  "product": {
    "barcode": "8901234567890",
    "name": "Whole Grain Breakfast Flakes",
    "brand": "Morning Harvest",
    "categories": ["Breakfast cereals", "Flakes"],
    "image_url": "https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg",
    "ingredients": {
      "source_text": "Whole grain wheat (85%), sugar, salt, barley malt extract",
      "normalized": [
        {
          "name": "Whole grain wheat",
          "match_status": "reference_match",
          "function": null,
          "ins_code": null
        }
      ]
    },
    "nutrition": {
      "basis": "100g",
      "energy_kcal": 365.0,
      "carbohydrates_g": 75.0,
      "sugars_g": 14.0,
      "fat_g": 2.5,
      "saturated_fat_g": 0.5,
      "protein_g": 9.0,
      "fibre_g": 10.0,
      "sodium_mg": 380.0,
      "salt_g": 0.95
    },
    "allergens": {
      "declared": ["en:gluten"],
      "traces": [],
      "unknown": false
    }
  },
  "source": {
    "name": "open_food_facts",
    "fetched_at": "2026-11-28T12:00:00Z",
    "last_modified": null
  },
  "data_quality": {
    "status": "partial",
    "missing_fields": []
  },
  "analysis": {
    "rule_versions": {
      "nutrition": "1.0",
      "ingredients": "1.0",
      "allergens": "1.0",
      "processing": "1.0"
    },
    "nutrition": {
      "findings": [
        {
          "field": "sugars_g",
          "value": 14.0,
          "unit": "g",
          "basis": "100g",
          "status": "above_threshold",
          "threshold": {
            "value": 10.0,
            "source": "WHO / FSSAI Reference",
            "version": "1.0"
          },
          "explanation": "Sugar level exceeds the configured threshold for breakfast cereals."
        }
      ]
    },
    "ingredients": {
      "parser_confidence": 0.92,
      "unmatched_terms": []
    },
    "allergens": {
      "findings": [
        {
          "allergen": "gluten",
          "state": "contains",
          "evidence": ["Declared on label: en:gluten", "Identified in ingredients: Whole grain wheat, barley malt extract"]
        }
      ]
    },
    "processing": {
      "classification": "processed",
      "evidence": ["Manufactured cereal flakes with added sugar and salt"]
    },
    "data_quality": {
      "status": "partial",
      "missing_fields": []
    },
    "assessment": {
      "score": null,
      "status": "not_scored",
      "rule_version": "1.0"
    },
    "personalization": {
      "items": [
        {
          "allergen": "gluten",
          "result": "match",
          "evidence": ["Matched user declared allergy to gluten"]
        }
      ]
    }
  }
}
```

#### Error Codes:
- `422`: `invalid_barcode`
- `404`: `product_not_found`
- `429`: `rate_limited`
- `502`: `source_unavailable`

---

### 3.3 Get Product Analysis
Retrieve standalone deterministic intelligence findings for a barcode.

- **Method:** `GET`
- **Path:** `/api/v1/products/{barcode}/analysis`
- **Auth:** Optional (`Bearer <access_token>`). Includes personalized assessment if authenticated.
- **Request:** None (Path parameter: `barcode`)

#### Response (200 OK)
```json
{
  "rule_versions": {
    "nutrition": "1.0",
    "ingredients": "1.0",
    "allergens": "1.0",
    "processing": "1.0"
  },
  "nutrition": {
    "findings": [
      {
        "field": "sugars_g",
        "value": 12.0,
        "unit": "g",
        "basis": "100g",
        "status": "above_threshold",
        "threshold": {
          "value": 10.0,
          "source": "WHO Guidelines",
          "version": "1.0"
        },
        "explanation": "Sugars content is above the configured moderate threshold."
      }
    ]
  },
  "ingredients": {
    "parser_confidence": 0.88,
    "unmatched_terms": []
  },
  "allergens": {
    "findings": [
      {
        "allergen": "milk",
        "state": "contains",
        "evidence": ["Declared in allergen tags", "Found in ingredients list: milk solids"]
      }
    ]
  },
  "processing": {
    "classification": "ultra_processed",
    "evidence": ["Contains emulsifier: INS 322"]
  },
  "data_quality": {
    "status": "partial",
    "missing_fields": []
  },
  "assessment": {
    "score": null,
    "status": "not_scored",
    "rule_version": "1.0"
  },
  "personalization": null
}
```

#### Error Codes:
- `422`: `invalid_barcode`
- `404`: `product_not_found`
- `502`: `source_unavailable`

---

### 3.3b Get Plain-Language Product Explanation
Generate a grounded plain-language explanation strictly from deterministic analysis findings (works with `AI_API_KEY` unset via deterministic fallback).

- **Method:** `GET`
- **Path:** `/api/v1/products/{barcode}/explanation`
- **Auth:** Optional (`Bearer <access_token>`). Personalized explanations are keyed per user and never shared.
- **Request:** None (Path parameter: `barcode`)

#### Response (200 OK)
```json
{
  "barcode": "8901234567890",
  "explanation": "Whole Grain Breakfast Flakes is above configured thresholds for: sugars_g (14.0 g per 100g). Declared/detected allergens: gluten.",
  "source": "deterministic",
  "cached": false,
  "data_gaps_noted": [],
  "rule_versions": {
    "nutrition": "1.0",
    "ingredients": "1.0",
    "allergens": "1.0",
    "processing": "1.0"
  },
  "disclaimer": "This summary is derived from available product label data only. It is not medical advice and does not guarantee that a product is free of allergens."
}
```

#### Error Codes:
- `422`: `invalid_barcode`
- `404`: `product_not_found`
- `429`: `rate_limited`
- `502`: `source_unavailable`

---

### 3.4 Search Products
Search the local product catalogue by name or brand.

- **Method:** `GET`
- **Path:** `/api/v1/products/search`
- **Auth:** None (Public)
- **Query Parameters:**
  - `q` (string, required): Search query term
  - `page` (integer, optional, default: 1): Page number
  - `page_size` (integer, optional, default: 20): Results per page

#### Response (200 OK)
```json
{
  "items": [
    {
      "barcode": "8901234567890",
      "name": "Whole Grain Breakfast Flakes",
      "brand": "Morning Harvest",
      "image_url": "https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg"
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

#### Error Codes:
- `422`: `validation_error`

---

### 3.5 Compare Products
Compare multiple products side by side on a normalized basis.

- **Method:** `POST`
- **Path:** `/api/v1/products/compare`
- **Auth:** None (Public)
- **Request Body:**
```json
{
  "barcodes": ["8901234567890", "8901234567891"]
}
```

#### Response (200 OK)
```json
{
  "comparable": true,
  "reason": null,
  "basis": "100g",
  "rows": [
    {
      "metric": "energy_kcal",
      "label": "Energy",
      "unit": "kcal",
      "values": {
        "8901234567890": 365.0,
        "8901234567891": 340.0
      }
    },
    {
      "metric": "sugars_g",
      "label": "Sugars",
      "unit": "g",
      "values": {
        "8901234567890": 14.0,
        "8901234567891": 4.5
      }
    },
    {
      "metric": "sodium_mg",
      "label": "Sodium",
      "unit": "mg",
      "values": {
        "8901234567890": 380.0,
        "8901234567891": 150.0
      }
    }
  ],
  "differences": [
    "Product 8901234567890 has 9.5g higher sugars per 100g than Product 8901234567891.",
    "Product 8901234567890 has 230.0mg higher sodium per 100g than Product 8901234567891."
  ],
  "allergen_findings": [
    {
      "barcode": "8901234567890",
      "name": "Whole Grain Breakfast Flakes",
      "unknown": false,
      "declared": ["en:gluten"],
      "traces": [],
      "findings": [
        {
          "allergen": "gluten",
          "state": "contains",
          "evidence": ["Declared in allergen tags: en:gluten"]
        }
      ]
    }
  ],
  "ingredient_summary": [
    {
      "barcode": "8901234567890",
      "name": "Whole Grain Breakfast Flakes",
      "parser_confidence": 0.92,
      "matched_count": 4,
      "unmatched_terms": []
    }
  ]
}
```

#### Error Codes:
- `404`: `product_not_found`
- `422`: `invalid_barcode` / `validation_error`

---

### 3.6 Find Comparable Alternatives
Find comparable alternatives in the same category with favorable nutrient profiles.

- **Method:** `GET`
- **Path:** `/api/v1/products/{barcode}/alternatives`
- **Auth:** None (Public)
- **Request:** None (Path parameter: `barcode`)

#### Response (200 OK)
```json
{
  "items": [
    {
      "product": {
        "barcode": "8901234567891",
        "name": "Organic Oat Flakes",
        "brand": "Pure Organics",
        "categories": ["Breakfast cereals", "Flakes"],
        "image_url": "https://images.openfoodfacts.org/images/products/890/123/456/7891/front_en.jpg"
      },
      "reason": "Lower sugars (4.5g vs 14.0g per 100g) in the same category."
    }
  ]
}
```

#### Error Codes:
- `422`: `invalid_barcode`
- `404`: `product_not_found`

---

## 4. User Account & Personalization Endpoints

All endpoints in this section require `Authorization: Bearer <access_token>`.

### 4.1 Get Current User Profile
- **Method:** `GET`
- **Path:** `/api/v1/users/me`
- **Auth:** Required (`Bearer`)
- **Request:** None

#### Response (200 OK)
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "auth_user_id": "supabase-auth-user-id-string",
  "email": "user@example.com",
  "display_name": "Alex Smith",
  "dietary_goal": "lower_sugar",
  "created_at": "2026-11-28T10:00:00Z",
  "updated_at": "2026-11-28T10:00:00Z"
}
```

#### Error Codes:
- `401`: `unauthorized`

---

### 4.2 Update User Profile
- **Method:** `PUT`
- **Path:** `/api/v1/users/me`
- **Auth:** Required (`Bearer`)
- **Request Body:**
```json
{
  "display_name": "Alex Smith",
  "dietary_goal": "lower_sugar"
}
```

#### Response (200 OK)
Returns the updated user profile object (same format as `GET /users/me`).

#### Error Codes:
- `401`: `unauthorized`
- `422`: `validation_error`

---

### 4.3 Get Declared Allergies
- **Method:** `GET`
- **Path:** `/api/v1/users/me/allergies`
- **Auth:** Required (`Bearer`)
- **Request:** None

#### Response (200 OK)
```json
{
  "items": [
    {
      "id": "223e4567-e89b-12d3-a456-426614174001",
      "allergen_id": "peanuts",
      "canonical_name": "Peanuts",
      "created_at": "2026-11-28T10:15:00Z"
    },
    {
      "id": "333e4567-e89b-12d3-a456-426614174002",
      "allergen_id": "milk",
      "canonical_name": "Milk",
      "created_at": "2026-11-28T10:15:00Z"
    }
  ]
}
```

#### Error Codes:
- `401`: `unauthorized`

---

### 4.4 Add Declared Allergy
- **Method:** `POST`
- **Path:** `/api/v1/users/me/allergies`
- **Auth:** Required (`Bearer`)
- **Request Body:**
```json
{
  "allergen_id": "gluten"
}
```

#### Response (201 Created)
```json
{
  "id": "443e4567-e89b-12d3-a456-426614174003",
  "allergen_id": "gluten",
  "canonical_name": "Gluten",
  "created_at": "2026-11-28T12:30:00Z"
}
```

#### Error Codes:
- `401`: `unauthorized`
- `409`: `conflict` (Allergy already declared)
- `422`: `validation_error`

---

### 4.5 Remove Declared Allergy
- **Method:** `DELETE`
- **Path:** `/api/v1/users/me/allergies/{id}`
- **Auth:** Required (`Bearer`)
- **Request:** None (Path parameter: `id`)

#### Response (204 No Content)
No response body.

#### Error Codes:
- `401`: `unauthorized`
- `404`: `not_found`

---

### 4.6 Get Dietary Preferences
- **Method:** `GET`
- **Path:** `/api/v1/users/me/preferences`
- **Auth:** Required (`Bearer`)
- **Request:** None

#### Response (200 OK)
```json
{
  "items": [
    {
      "id": "553e4567-e89b-12d3-a456-426614174004",
      "preference_type": "diet",
      "preference_value": "vegetarian"
    },
    {
      "id": "663e4567-e89b-12d3-a456-426614174005",
      "preference_type": "ingredient_avoidance",
      "preference_value": "palm_oil"
    }
  ]
}
```

#### Error Codes:
- `401`: `unauthorized`

---

### 4.7 Update Dietary Preferences
Replaces or updates the user's declared preferences.

- **Method:** `PUT`
- **Path:** `/api/v1/users/me/preferences`
- **Auth:** Required (`Bearer`)
- **Request Body:**
```json
{
  "preferences": [
    {
      "preference_type": "diet",
      "preference_value": "vegan"
    },
    {
      "preference_type": "ingredient_avoidance",
      "preference_value": "artificial_sweeteners"
    }
  ]
}
```

#### Response (200 OK)
```json
{
  "items": [
    {
      "id": "773e4567-e89b-12d3-a456-426614174006",
      "preference_type": "diet",
      "preference_value": "vegan"
    },
    {
      "id": "883e4567-e89b-12d3-a456-426614174007",
      "preference_type": "ingredient_avoidance",
      "preference_value": "artificial_sweeteners"
    }
  ]
}
```

#### Error Codes:
- `401`: `unauthorized`
- `422`: `validation_error`

---

### 4.8 Get Scan History
- **Method:** `GET`
- **Path:** `/api/v1/users/me/history`
- **Auth:** Required (`Bearer`)
- **Query Parameters:**
  - `page` (integer, optional, default: 1)
  - `page_size` (integer, optional, default: 20)

#### Response (200 OK)
```json
{
  "items": [
    {
      "id": "993e4567-e89b-12d3-a456-426614174008",
      "barcode": "8901234567890",
      "product_name": "Whole Grain Breakfast Flakes",
      "brand": "Morning Harvest",
      "image_url": "https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg",
      "scanned_at": "2026-11-28T12:00:00Z"
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

#### Error Codes:
- `401`: `unauthorized`

---

## 5. Missing Product Submissions

### 5.1 Create Missing Product Submission
- **Method:** `POST`
- **Path:** `/api/v1/submissions`
- **Auth:** Required (`Bearer`)
- **Request Body:**
```json
{
  "barcode": "8901234567899",
  "product_name": "Artisanal Multigrain Bread",
  "brand": "Baker's Choice",
  "notes": "Purchased at local organic store"
}
```

#### Response (201 Created)
```json
{
  "id": "sub-123e4567-e89b-12d3-a456-426614174000",
  "barcode": "8901234567899",
  "product_name": "Artisanal Multigrain Bread",
  "brand": "Baker's Choice",
  "status": "pending_review",
  "submitted_at": "2026-11-28T13:00:00Z",
  "images": []
}
```

#### Error Codes:
- `401`: `unauthorized`
- `422`: `invalid_barcode` / `validation_error`

---

### 5.2 List My Submissions
- **Method:** `GET`
- **Path:** `/api/v1/submissions/me`
- **Auth:** Required (`Bearer`)
- **Query Parameters:**
  - `page` (integer, optional, default: 1)
  - `page_size` (integer, optional, default: 20)

#### Response (200 OK)
```json
{
  "items": [
    {
      "id": "sub-123e4567-e89b-12d3-a456-426614174000",
      "barcode": "8901234567899",
      "product_name": "Artisanal Multigrain Bread",
      "brand": "Baker's Choice",
      "status": "pending_review",
      "submitted_at": "2026-11-28T13:00:00Z",
      "reviewed_at": null,
      "images": []
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

#### Error Codes:
- `401`: `unauthorized`

---

### 5.3 Upload Submission Image
- **Method:** `POST`
- **Path:** `/api/v1/submissions/{id}/images`
- **Auth:** Required (`Bearer`)
- **Content-Type:** `multipart/form-data`
- **Form Fields:**
  - `file`: Binary image data (JPEG, PNG, WebP)
  - `image_type`: `"front"` | `"ingredients"` | `"nutrition"` | `"packaging"`

#### Response (201 Created)
```json
{
  "id": "img-123e4567-e89b-12d3-a456-426614174000",
  "submission_id": "sub-123e4567-e89b-12d3-a456-426614174000",
  "storage_path": "submissions/sub-123e4567-e89b-12d3-a456-426614174000/ingredients.jpg",
  "image_type": "ingredients",
  "created_at": "2026-11-28T13:05:00Z"
}
```

#### Error Codes:
- `401`: `unauthorized`
- `404`: `not_found`
- `422`: `validation_error`

---

### 5.4 Run OCR on Submission Image
Optional OCR extraction to aid manual transcription (never treated as verified source data without human review).

- **Method:** `POST`
- **Path:** `/api/v1/submissions/{id}/ocr`
- **Auth:** Required (`Bearer`)
- **Request Body:**
```json
{
  "image_id": "img-123e4567-e89b-12d3-a456-426614174000"
}
```

#### Response (200 OK)
```json
{
  "submission_id": "sub-123e4567-e89b-12d3-a456-426614174000",
  "extracted_text": "INGREDIENTS: Whole wheat flour, water, yeast, salt, malt extract.",
  "confidence": 0.89,
  "field_confidences": {
    "ingredients_text": 0.75
  },
  "parsed_fields": {
    "ingredients_text": "Whole wheat flour, water, yeast, salt, malt extract"
  },
  "is_suggestion": true
}
```

#### Error Codes:
- `401`: `unauthorized`
- `403`: `forbidden`
- `404`: `not_found`
- `422`: `validation_error`

---

## 6. Admin Submission Review Endpoints

All admin endpoints require an authenticated user with administrative privileges (`role: admin`).

### 6.1 List Submissions for Review
- **Method:** `GET`
- **Path:** `/api/v1/admin/submissions`
- **Auth:** Required (`Bearer` + Admin role)
- **Query Parameters:**
  - `status` (string, optional: `"pending_review"`, `"approved"`, `"rejected"`, `"correction_requested"`)
  - `page` (integer, optional, default: 1)
  - `page_size` (integer, optional, default: 20)

#### Response (200 OK)
```json
{
  "items": [
    {
      "id": "sub-123e4567-e89b-12d3-a456-426614174000",
      "submitted_by": "123e4567-e89b-12d3-a456-426614174000",
      "barcode": "8901234567899",
      "product_name": "Artisanal Multigrain Bread",
      "brand": "Baker's Choice",
      "status": "pending_review",
      "submitted_at": "2026-11-28T13:00:00Z",
      "reviewed_by": null,
      "reviewed_at": null,
      "images": [
        {
          "id": "img-123e4567-e89b-12d3-a456-426614174000",
          "image_type": "ingredients",
          "storage_path": "submissions/sub-123e4567-e89b-12d3-a456-426614174000/ingredients.jpg"
        }
      ]
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

#### Error Codes:
- `401`: `unauthorized`
- `403`: `forbidden`

---

### 6.2 Review and Decide on Submission
- **Method:** `POST`
- **Path:** `/api/v1/admin/submissions/{id}/decision`
- **Auth:** Required (`Bearer` + Admin role)
- **Request Body:**
```json
{
  "decision": "approved",
  "notes": "Verified against clear photograph of the nutrition and ingredients label.",
  "normalized_product_data": null
}
```

#### Response (200 OK)
```json
{
  "id": "sub-123e4567-e89b-12d3-a456-426614174000",
  "status": "approved",
  "reviewed_by": "admin-user-uuid",
  "reviewed_at": "2026-11-28T14:00:00Z",
  "notes": "Verified against clear photograph of the nutrition and ingredients label."
}
```

#### Error Codes:
- `401`: `unauthorized`
- `403`: `forbidden`
- `404`: `not_found`
- `422`: `validation_error`
