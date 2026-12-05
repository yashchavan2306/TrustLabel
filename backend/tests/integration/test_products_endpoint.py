import asyncio
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import get_product_service
from app.core.config import Settings
from app.main import app
from app.repositories.product_repository import ProductRepository
from app.schemas.product import NormalizedProductDocument, ProductSourceDocument
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


class InMemoryProductRepository(ProductRepository):
    """In-memory stand-in for MongoDB collections to verify caching and provenance."""

    def __init__(self) -> None:
        super().__init__(db=None)
        self.products: dict[str, NormalizedProductDocument] = {}
        self.sources: dict[tuple[str, str], ProductSourceDocument] = {}
        self.negative_cache: dict[str, datetime] = {}

    async def get_product(self, barcode: str) -> NormalizedProductDocument | None:
        return self.products.get(barcode)

    async def upsert_product(self, document: NormalizedProductDocument) -> None:
        self.products[document.id] = document

    async def upsert_product_source(self, source_doc: ProductSourceDocument) -> None:
        self.sources[(source_doc.source, source_doc.barcode)] = source_doc

    async def is_negatively_cached(self, barcode: str, now: datetime) -> bool:
        expires_at = self.negative_cache.get(barcode)
        return expires_at is not None and expires_at > now

    async def set_negative_cache(self, barcode: str, expires_at: datetime) -> None:
        self.negative_cache[barcode] = expires_at

    async def clear_negative_cache(self, barcode: str) -> None:
        self.negative_cache.pop(barcode, None)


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


@pytest.fixture
def repo() -> InMemoryProductRepository:
    return InMemoryProductRepository()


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
async def test_get_product_fetches_off_persists_provenance_and_uses_fresh_cache(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    off_calls = 0
    payload = _load_fixture("off_full_product.json")

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal off_calls
        off_calls += 1
        return httpx.Response(200, json=payload)

    _override_service(repo, handler)

    # First call hits OFF and stores raw + normalized records
    res1 = await async_client.get("/api/v1/products/3017620422003")
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["status"] == "found"
    assert body1["freshness_warning"] is None
    assert body1["product"]["name"] == "Nutella"
    assert body1["product"]["nutrition"]["sodium_mg"] == 42.8
    assert body1["product"]["nutrition"]["salt_g"] == 0.107
    assert body1["source"]["name"] == "open_food_facts"
    assert body1["data_quality"]["status"] == "complete"
    assert off_calls == 1
    assert "3017620422003" in repo.products
    assert ("open_food_facts", "3017620422003") in repo.sources

    # Second call hits fresh cache without calling OFF
    res2 = await async_client.get("/api/v1/products/3017620422003")
    assert res2.status_code == 200
    assert off_calls == 1


@pytest.mark.asyncio
async def test_get_product_returns_422_on_invalid_barcode_without_hitting_off(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    off_calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal off_calls
        off_calls += 1
        return httpx.Response(200, json={})

    _override_service(repo, handler)

    res = await async_client.get("/api/v1/products/not-a-barcode")
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "invalid_barcode"
    assert off_calls == 0


@pytest.mark.asyncio
async def test_get_product_returns_404_and_uses_negative_cache(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    off_calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal off_calls
        off_calls += 1
        return httpx.Response(404, json={"status": 0})

    _override_service(repo, handler)

    res1 = await async_client.get("/api/v1/products/8901491101837")
    assert res1.status_code == 404
    assert res1.json()["error"]["code"] == "product_not_found"
    assert off_calls == 1

    # Second request should hit negative cache and NOT call OFF
    res2 = await async_client.get("/api/v1/products/8901491101837")
    assert res2.status_code == 404
    assert res2.json()["error"]["code"] == "product_not_found"
    assert off_calls == 1


@pytest.mark.asyncio
async def test_get_product_returns_502_on_off_timeout_when_no_cache(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("upstream timeout")

    _override_service(repo, handler)

    res = await async_client.get("/api/v1/products/3017620422003")
    assert res.status_code == 502
    assert res.json()["error"]["code"] == "source_unavailable"


@pytest.mark.asyncio
async def test_get_product_returns_429_on_off_rate_limit_when_no_cache(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429)

    _override_service(repo, handler)

    res = await async_client.get("/api/v1/products/3017620422003")
    assert res.status_code == 429
    assert res.json()["error"]["code"] == "rate_limited"


@pytest.mark.asyncio
async def test_get_product_returns_stale_with_warning_when_off_fails(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    payload = _load_fixture("off_partial_product.json")
    should_fail = False

    def handler(request: httpx.Request) -> httpx.Response:
        if should_fail:
            raise httpx.ReadTimeout("upstream down")
        return httpx.Response(200, json=payload)

    _override_service(repo, handler, settings=_make_settings(PRODUCT_CACHE_TTL_SECONDS=60))

    # Populate cache first
    res1 = await async_client.get("/api/v1/products/8901491101837")
    assert res1.status_code == 200
    assert res1.json()["status"] == "found"

    # Age the cached record beyond TTL
    repo.products["8901491101837"].source.fetched_at = datetime.now(timezone.utc) - timedelta(hours=2)
    should_fail = True

    res2 = await async_client.get("/api/v1/products/8901491101837")
    assert res2.status_code == 200
    body2 = res2.json()
    assert body2["status"] == "stale"
    assert body2["freshness_warning"] is not None
    assert body2["product"]["barcode"] == "8901491101837"


@pytest.mark.asyncio
async def test_concurrent_requests_for_same_barcode_deduplicate_off_calls(
    async_client: AsyncClient,
    repo: InMemoryProductRepository,
):
    off_calls = 0
    payload = _load_fixture("off_full_product.json")

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal off_calls
        off_calls += 1
        return httpx.Response(200, json=payload)

    # Use async handler delay by overriding OpenFoodFactsClient.fetch_product directly
    cfg = _make_settings()
    in_flight: dict = {}

    class SlowMockOFFClient(OpenFoodFactsClient):
        async def fetch_product(self, barcode: str):
            await asyncio.sleep(0.05)
            return await super().fetch_product(barcode)

    def _factory():
        http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        off_client = SlowMockOFFClient(settings=cfg, http_client=http_client)
        return ProductService(repository=repo, off_client=off_client, settings=cfg, in_flight=in_flight)

    app.dependency_overrides[get_product_service] = _factory

    responses = await asyncio.gather(
        *[async_client.get("/api/v1/products/3017620422003") for _ in range(5)]
    )

    assert all(r.status_code == 200 for r in responses)
    assert off_calls == 1
