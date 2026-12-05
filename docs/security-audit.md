# Backend Security & Hardening Audit

**Audit Date:** 2026-12-05  
**Scope:** FastAPI backend (`backend/`), middleware, auth, validation, rate limiting, error tracking, and installed Python dependencies.

---

## 1. HTTP Security Headers (`backend/app/main.py`)
`SecurityHeadersMiddleware` attaches the following headers to every API response:
- `X-Content-Type-Options: nosniff` (prevents MIME-type sniffing)
- `X-Frame-Options: DENY` (prevents clickjacking)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Cache-Control: no-store` on `/api/v1/users/*` and `/api/v1/admin/*` responses to avoid caching personal allergy/profile/admin payloads in shared proxies or browsers.

---

## 2. CORS Configuration Review (`backend/app/main.py`, `backend/app/core/config.py`)
- Origins are explicitly driven from `Settings.CORS_ORIGINS` (defaulting to local frontend dev ports `http://localhost:5173` and `http://localhost:3000`, never `["*"]` with credentials).
- Tightened `allow_methods` to `["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]` and `allow_headers` to `["Authorization", "Content-Type", "Accept"]` instead of wildcard `["*"]`.
- **Production checklist:** Set `CORS_ORIGINS` strictly to the deployed Vercel frontend origin(s) before production launch.

---

## 3. Input Validation & Upload Hardening Audit
- **Barcodes:** `validate_barcode` enforces ASCII digits-only, GS1 lengths (`8`, `12`, `13`, `14`), and Modulo-10 check digit verification before any database or Open Food Facts call.
- **Schemas:** All request and response payloads use Pydantic v2 validation; global exception handlers return the contract envelope without leaking stack traces.
- **Image Uploads (`backend/app/services/storage_service.py`):**
  - Allow-listed MIME types (`image/jpeg`, `image/png`, `image/webp`) only.
  - Size limit enforced (`MAX_UPLOAD_IMAGE_BYTES`, default 5 MiB).
  - Binary magic-byte + structural header verification (`IHDR` for PNG, `SOI` markers for JPEG, `RIFF/WEBP` chunks for WebP) rejects spoofed HTML/SVG/binary files.
  - User-supplied filenames are discarded in favor of randomized UUID paths (`submissions/{submission_id}/{uuid4()}.{ext}`).
- **Authentication & Authorization (`backend/app/core/security.py`):**
  - Supabase JWTs verified locally against `{SUPABASE_URL}/auth/v1/.well-known/jwks.json` (`ES256`/`RS256`, `aud`, `iss`, `exp`, `sub` required; symmetric `HS*` and `none` algorithms rejected).
  - Ownership checks enforced on allergies (`403 forbidden` on cross-user delete), submissions (`403 forbidden` on non-owner image upload/OCR), and admin routes (`require_admin_claims` -> `403 forbidden` for non-admin tokens).

---

## 4. Rate Limiting & Error Tracking Scrubbing
- **Rate Limiting (`backend/app/core/rate_limit.py`):** Sliding-window limits applied to `POST /scanner/scan`, `GET /products/search`, `POST /submissions/{id}/images`, `POST /submissions/{id}/ocr`, and `GET /products/{barcode}/explanation`, returning contract `429 rate_limited`. Backed by `InMemorySlidingWindowRateLimiter` behind `RateLimiterBackend` protocol (Redis-ready via `REDIS_URL`).
- **Error Tracking (`backend/app/core/error_tracking.py`):** Optional behind `ERROR_TRACKING_ENABLED` + `ERROR_TRACKING_DSN`. Recursively redacts sensitive keys (`authorization`, `token`, `secret`, `password`, `api_key`, `email`, `allergies`, `dietary_preferences`) and strips `Bearer ...` and email patterns before capturing events.

---

## 5. Installed Dependency Audit (`backend/.venv` as of 2026-12-05)
Audited installed packages against active maintenance and security practices:
- `fastapi 0.165.0`, `starlette 1.10.0`, `pydantic 2.14.4`, `pydantic-settings 2.16.3`, `uvicorn 0.55.0`
- `pymongo 4.20.2` (native `AsyncMongoClient`; avoided deprecated/EOL `motor`)
- `sqlalchemy 2.1.10`, `psycopg 3.3.9`, `alembic 1.20.1`
- `PyJWT 2.15.1` + `cryptography 51.0.1` (avoided unmaintained `python-jose`)
- `httpx 0.29.0`, `python-multipart 0.0.34`, `python-dotenv 1.2.4`
- **Action item for CI:** Run `pip-audit` in the backend CI pipeline against `backend/requirements.txt` before production release (no `pip-audit` binary is installed in this offline workspace).
