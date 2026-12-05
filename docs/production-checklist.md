# Production Deployment Checklist

Complete every item below before exposing the Food Intelligence Platform to public traffic.

---

## 1. CORS & Transport Security (HTTPS)
- [ ] Set `CORS_ORIGINS` strictly to the exact deployed frontend origin(s) (e.g., `["https://app.yourdomain.com"]`), removing `http://localhost:*`.
- [ ] Confirm HTTPS / TLS termination is enforced at the edge/load balancer (Vercel for frontend, Render/Railway for backend) and HTTP redirects to HTTPS.
- [ ] Verify `SecurityHeadersMiddleware` headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store` on `/users/*` and `/admin/*`) are preserved behind the reverse proxy.

## 2. Secrets & Credential Rotation
- [ ] Confirm no `.env` files, API keys, or service-role keys exist in Git history.
- [ ] Configure `SUPABASE_SERVICE_ROLE_KEY`, `POSTGRES_DATABASE_URL`, `MONGODB_URI`, `AI_API_KEY`, and `ERROR_TRACKING_DSN` exclusively in the hosting platform's secret manager (`sync: false` in `render.yaml`).
- [ ] Establish a scheduled rotation policy (every 90 days or immediately upon suspected exposure) for:
  - Database passwords (MongoDB and PostgreSQL)
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `AI_API_KEY` and `ERROR_TRACKING_DSN`
- [ ] Confirm Supabase asymmetric JWT signing keys (`/.well-known/jwks.json`) rotate cleanly without downtime (verified by `SupabaseJWTVerifier` `kid` refresh).

## 3. Backups & Data Durability
- [ ] Enable automated daily backups and point-in-time recovery (PITR) on managed PostgreSQL (`users`, `user_profiles`, `user_allergies`, `dietary_preferences`, `scan_history`, `product_assessments`, `product_submissions`, `verification_records`).
- [ ] Enable automated snapshots on managed MongoDB (`products`, `product_sources`) and test a restore drill into a staging cluster.
- [ ] Configure retention/backup policies on the Supabase Storage `submissions` bucket for audit images.

## 4. Rate Limiting & Abuse Protection
- [ ] Keep `RATE_LIMIT_ENABLED=true`.
- [ ] Before scaling beyond 1 backend worker/replica, implement and wire a Redis-backed `RateLimiterBackend` using `REDIS_URL` so scan, search, OCR, upload, and AI limits are enforced globally across instances.
- [ ] Verify `OPEN_FOOD_FACTS_USER_AGENT` contains a real contact email/URL and `PRODUCT_CACHE_TTL_SECONDS` is tuned to stay well below Open Food Facts API rate limits.

## 5. Domain Verification & Legal/Attribution Compliance
- [ ] Replace all `PLACEHOLDER: verify` nutrition thresholds in `backend/app/intelligence/nutrition_rules.py` with verified FSSAI / WHO citations.
- [ ] Plug a real `OCRProvider` adapter into `get_ocr_provider` if enabling automated OCR extraction.
- [ ] Confirm frontend and public pages display Open Food Facts ODbL database attribution and CC-BY-SA image attribution as documented in [docs/intelligence-methodology.md](intelligence-methodology.md).
- [ ] Verify `ERROR_TRACKING_ENABLED=true` only after testing that sensitive headers, tokens, emails, and allergy payloads remain scrubbed.
