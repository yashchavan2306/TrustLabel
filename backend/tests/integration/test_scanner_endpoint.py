import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import get_product_service
from app.core.config import Settings
from app.main import app
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService
from tests.integration.test_products_endpoint import InMemoryProductRepository

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


def _load_fixture(name: str) -> dict:
    return json.loads((FIXTURES_DIR / name).read_text(encoding="utf-8"))


def _make_settings(**overrides) -> Settings:
    defaults = {
        "OPEN_FOOD_FACTS_BASE_URL": "https://world.openfoodfacts.org",
        "OPEN_FOOD_FACTS_USER_AGENT": "FoodIntelligenceTest/1.0 (qa@example.com)",
        "OPEN_FOOD_FACTS_TIMEOUT_SECONDS": 2.0,
        "OPEN_FOOD_FACTS_MAX_RETRIES": 1,
        "OPEN_FOOD_FACTS_RETRY_BACKOFF_SECONDS": 0.0,
        "PRODUCT_CACHE_TTL_SECONDS": 3600,
        "NEGATIVE_CACHE_TTL_SECONDS": 600,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _override_service(repo: InMemoryProductRepository, handler, settings: Settings | None = None):
    cfg = settings or _make_settings()
    in_flight: dict = {}

    def _factory():
        http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        off_client = OpenFoodFactsClient(settings=cfg, http_client=http_client)
        return ProductService(repository=repo, off_client=off_client, settings=cfg, in_flight=in_flight)

    app.dependency_overrides[get_product_service] = _factory


@pytest.fixture(autouse=True)
def clear_dependency_overrides():
    yield
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_scan_returns_200_with_product_and_analysis(async_client: AsyncClient):
    repo = InMemoryProductRepository()
    payload = _load_fixture("off_full_product.json")

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    _override_service(repo, handler)

    res = await async_client.post("/api/v1/scanner/scan", json={"barcode": "3017620422003"})
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "found"
    assert body["freshness_warning"] is None
    assert body["product"]["barcode"] == "3017620422003"
    assert body["product"]["name"] == "Nutella"
    assert body["source"]["name"] == "open_food_facts"
    assert body["data_quality"]["status"] == "complete"
    assert body["analysis"] is not None
    assert body["analysis"]["rule_versions"] == {
        "nutrition": "1.0",
        "ingredients": "1.0",
        "allergens": "1.0",
        "processing": "1.0",
    }
    assert body["analysis"]["assessment"] == {
        "score": None,
        "status": "not_scored",
        "rule_version": "1.0",
    }
    assert body["analysis"]["personalization"] is None


@pytest.mark.asyncio
async def test_scan_returns_stale_with_warning_on_off_failure(async_client: AsyncClient):
    repo = InMemoryProductRepository()
    payload = _load_fixture("off_partial_product.json")
    should_fail = False

    def handler(request: httpx.Request) -> httpx.Response:
        if should_fail:
            raise httpx.ReadTimeout("upstream down")
        return httpx.Response(200, json=payload)

    _override_service(repo, handler, settings=_make_settings(PRODUCT_CACHE_TTL_SECONDS=60))

    res1 = await async_client.post("/api/v1/scanner/scan", json={"barcode": "8901491101837"})
    assert res1.status_code == 200

    repo.products["8901491101837"].source.fetched_at = datetime.now(timezone.utc) - timedelta(hours=2)
    should_fail = True

    res2 = await async_client.post("/api/v1/scanner/scan", json={"barcode": "8901491101837"})
    assert res2.status_code == 200
    body2 = res2.json()
    assert body2["status"] == "stale"
    assert body2["freshness_warning"] is not None
    assert body2["analysis"] is not None
    assert body2["analysis"]["assessment"]["status"] == "not_scored"


@pytest.mark.asyncio
async def test_scan_rejects_invalid_barcode_with_422(async_client: AsyncClient):
    repo = InMemoryProductRepository()

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={})

    _override_service(repo, handler)

    res = await async_client.post("/api/v1/scanner/scan", json={"barcode": "invalid-code"})
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "invalid_barcode"


@pytest.mark.asyncio
async def test_scan_rejects_missing_barcode_field_with_422(async_client: AsyncClient):
    res = await async_client.post("/api/v1/scanner/scan", json={})
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "invalid_barcode"


@pytest.mark.asyncio
async def test_scan_returns_404_when_product_not_found(async_client: AsyncClient):
    repo = InMemoryProductRepository()

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404, json={"status": 0})

    _override_service(repo, handler)

    res = await async_client.post("/api/v1/scanner/scan", json={"barcode": "8901491101837"})
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "product_not_found"


@pytest.mark.asyncio
async def test_scan_returns_502_when_off_unavailable_and_uncached(async_client: AsyncClient):
    repo = InMemoryProductRepository()

    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused")

    _override_service(repo, handler)

    res = await async_client.post("/api/v1/scanner/scan", json={"barcode": "3017620422003"})
    assert res.status_code == 502
    assert res.json()["error"]["code"] == "source_unavailable"
