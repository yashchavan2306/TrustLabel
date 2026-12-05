import json
from pathlib import Path

import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import get_product_repository, get_product_service
from app.core.config import Settings, get_settings
from app.core.error_tracking import ErrorTracker, scrub_sensitive_data
from app.core.rate_limit import reset_rate_limiter
from app.main import app
from app.schemas.product import ProductNutrition
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService
from scripts.evaluate_allergens import evaluate_cases
from tests.integration.test_search_and_compare import (
    SearchableInMemoryProductRepository,
    _make_doc,
)


@pytest.fixture(autouse=True)
def clear_overrides():
    reset_rate_limiter()
    yield
    app.dependency_overrides.clear()
    reset_rate_limiter()


def test_error_tracker_scrubs_tokens_emails_and_personal_data():
    settings = Settings(ERROR_TRACKING_ENABLED=True, ERROR_TRACKING_DSN="https://dsn.example/1")
    tracker = ErrorTracker(settings)

    event = tracker.capture_exception(
        RuntimeError("Failure with Bearer eyJhbGciOi.secret.token and alex@example.com"),
        context={
            "headers": {"authorization": "Bearer super-secret-jwt", "x-req": "req-1"},
            "email": "alex@example.com",
            "allergies": ["peanuts"],
        },
    )
    assert event is not None
    serialized = json.dumps(event)
    assert "super-secret-jwt" not in serialized
    assert "eyJhbGciOi" not in serialized
    assert "alex@example.com" not in serialized
    assert "peanuts" not in serialized
    assert event["context"]["headers"]["authorization"] == "[REDACTED]"


@pytest.mark.asyncio
async def test_security_headers_present_and_cors_configured(async_client: AsyncClient):
    res = await async_client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )
    assert res.status_code == 200
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert res.headers["access-control-allow-origin"] == "http://localhost:5173"


@pytest.mark.asyncio
async def test_rate_limiting_enforces_429_on_search_scan_and_ai_endpoints(async_client: AsyncClient):
    repo = SearchableInMemoryProductRepository()
    await repo.upsert_product(
        _make_doc(
            "3017620422003",
            "Nutella",
            "Ferrero",
            ["Spreads"],
            ProductNutrition(basis="100g", sugars_g=56.3),
        )
    )

    cfg = Settings(
        RATE_LIMIT_ENABLED=True,
        RATE_LIMIT_SEARCH_PER_MIN=2,
        RATE_LIMIT_SCAN_PER_MIN=2,
        RATE_LIMIT_AI_PER_MIN=2,
        OPEN_FOOD_FACTS_USER_AGENT="FoodIntelligenceTest/1.0 (qa@example.com)",
        PRODUCT_CACHE_TTL_SECONDS=86400,
    )

    def _service():
        http_client = httpx.AsyncClient(
            transport=httpx.MockTransport(lambda req: httpx.Response(404, json={"status": 0}))
        )
        return ProductService(
            repository=repo,
            off_client=OpenFoodFactsClient(settings=cfg, http_client=http_client),
            settings=cfg,
            in_flight={},
        )

    app.dependency_overrides[get_settings] = lambda: cfg
    app.dependency_overrides[get_product_repository] = lambda: repo
    app.dependency_overrides[get_product_service] = _service

    # Search rate limit (limit=2)
    assert (await async_client.get("/api/v1/products/search?q=nutella")).status_code == 200
    assert (await async_client.get("/api/v1/products/search?q=nutella")).status_code == 200
    search_429 = await async_client.get("/api/v1/products/search?q=nutella")
    assert search_429.status_code == 429
    assert search_429.json()["error"]["code"] == "rate_limited"

    # AI explanation endpoint rate limit (limit=2)
    assert (await async_client.get("/api/v1/products/3017620422003/explanation")).status_code == 200
    assert (await async_client.get("/api/v1/products/3017620422003/explanation")).status_code == 200
    ai_429 = await async_client.get("/api/v1/products/3017620422003/explanation")
    assert ai_429.status_code == 429
    assert ai_429.json()["error"]["code"] == "rate_limited"

    # Scan rate limit (limit=2)
    assert (await async_client.post("/api/v1/scanner/scan", json={"barcode": "3017620422003"})).status_code == 200
    assert (await async_client.post("/api/v1/scanner/scan", json={"barcode": "3017620422003"})).status_code == 200
    scan_429 = await async_client.post("/api/v1/scanner/scan", json={"barcode": "3017620422003"})
    assert scan_429.status_code == 429
    assert scan_429.json()["error"]["code"] == "rate_limited"


def test_allergen_evaluation_fixtures_have_zero_false_negatives_and_detects_missed_cases():
    fixtures_path = Path(__file__).resolve().parents[1] / "fixtures" / "allergen_eval_cases.json"
    cases = json.loads(fixtures_path.read_text(encoding="utf-8"))
    metrics = evaluate_cases(cases)

    assert metrics.total_assertions > 0
    assert metrics.false_negatives == []
    assert metrics.false_positives == []
    assert metrics.other_mismatches == []
    assert metrics.exact_matches == metrics.total_assertions

    # Verify the evaluator accurately catches a false negative if one were introduced
    injected_miss = [
        {
            "case_id": "synthetic_miss_check",
            "ingredients_text": "Oats, Sugar",
            "declared": [],
            "traces": [],
            "unknown_declaration": False,
            "expected": {"milk": "contains"},
        }
    ]
    miss_metrics = evaluate_cases(injected_miss)
    assert len(miss_metrics.false_negatives) == 1
