# Food Intelligence Platform (TrustLabel)

A web-first packaged food product intelligence platform built with **React + Vite** (frontend) and **Python + FastAPI** (backend), using **Open Food Facts** as the sole external product-data source.

- Technical Blueprint: [food_intelligence_platform_README.md](food_intelligence_platform_README.md)
- API Contract: [docs/api-contracts.md](docs/api-contracts.md)
- Intelligence Methodology & OFF Attribution: [docs/intelligence-methodology.md](docs/intelligence-methodology.md)
- Security Audit: [docs/security-audit.md](docs/security-audit.md)
- Production Checklist: [docs/production-checklist.md](docs/production-checklist.md)

---

## Backend

The backend (`backend/`) is a modular FastAPI monolith coordinating **MongoDB** (product records & raw Open Food Facts provenance) and **PostgreSQL** (users, declared allergies, dietary preferences, scan history, derived assessments, missing-product submissions, and audit records).

### 1. Local Setup

1. **Start MongoDB and PostgreSQL via Docker Compose:**
   ```bash
   cp .env.example .env
   # Edit .env with local dev credentials (never commit .env)
   docker compose up -d
   ```

2. **Create a Python virtual environment and install dependencies:**
   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Ensure MONGODB_URI and POSTGRES_DATABASE_URL match your root .env credentials
   ```

4. **Apply database migrations and run the API:**
   ```bash
   alembic upgrade head
   uvicorn app.main:app --reload --port 8000
   ```
   Verify health at `http://localhost:8000/api/v1/health`.

### 2. Key Environment Variables (`backend/.env.example`)

| Variable | Purpose | Required |
|---|---|---|
| `APP_ENV` | Runtime environment (`development` / `production`) | Yes |
| `API_PREFIX` | API base route prefix (default `/api/v1`) | Yes |
| `MONGODB_URI` | MongoDB connection string | Yes (DB features) |
| `MONGODB_DATABASE` | MongoDB database name (`food_intelligence`) | Yes |
| `POSTGRES_DATABASE_URL` | Async SQLAlchemy URL (`postgresql+psycopg://...`) | Yes (User/Admin DB) |
| `SUPABASE_URL` | Supabase project base URL for JWKS & Storage | Yes (Auth/Uploads) |
| `SUPABASE_ANON_KEY` | Supabase anon key | Optional (Backend) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key for object storage | Yes (Uploads) |
| `SUPABASE_STORAGE_BUCKET` | Storage bucket name (default `submissions`) | Yes (Uploads) |
| `OPEN_FOOD_FACTS_USER_AGENT` | Descriptive `AppName/Version (contact)` User-Agent | Yes |
| `CORS_ORIGINS` | JSON array or comma-separated allowed frontend origins | Yes |
| `RATE_LIMIT_ENABLED` | Enable per-endpoint sliding-window rate limits | Recommended |
| `REDIS_URL` | Optional Redis connection URL for multi-replica rate limits | Production |
| `AI_API_KEY` | Optional LLM API key for plain-language explanations | Optional |
| `ERROR_TRACKING_ENABLED` / `ERROR_TRACKING_DSN` | Optional scrubbed error reporter settings | Optional |

### 3. Tests & Quality Checks

All unit and integration tests mock external HTTP and database boundaries:

```bash
cd backend
pytest tests/ -v
python scripts/evaluate_allergens.py
```

To run the Open Food Facts product coverage experiment against your own barcode CSV (`barcode,brand,category`):

```bash
cd backend
python scripts/coverage_experiment.py \
  --input scripts/sample_barcodes.csv \
  --output-csv coverage_per_product.csv \
  --output-md coverage_summary.md \
  --delay-seconds 4.0
```

### 4. Database Migrations

PostgreSQL schema changes are managed with Alembic (async `psycopg` v3):

```bash
cd backend
alembic upgrade head
alembic revision --autogenerate -m "describe_change"
```

### 5. Deployment

A production-ready non-root container definition lives at `backend/Dockerfile` and a Render Blueprint lives at `render.yaml`:
- Uses `runtime: docker` with `dockerfilePath: ./backend/Dockerfile`
- Health check configured on `GET /api/v1/health`
- Sensitive values and environment-specific URLs use `sync: false` (configured in the host dashboard, never committed)

See [docs/production-checklist.md](docs/production-checklist.md) before public release.

### 6. Known Limitations

- **Source dependency:** Product records come exclusively from Open Food Facts; missing or outdated labels can lag physical packaging.
- **Placeholder nutrition thresholds:** Default nutrient thresholds in `backend/app/intelligence/nutrition_rules.py` are marked `PLACEHOLDER: verify` until validated against authoritative FSSAI/WHO references.
- **Scoring & medical claims:** General assessments return `score: null, status: "not_scored"`. Findings explain label data only and are not medical advice or a safety guarantee.
- **OCR & rate limiting:** Default OCR provider is a swappable stub (`DefaultStubOCRProvider`) and rate limiting is in-memory until a Redis backend is wired for multi-instance scaling.
