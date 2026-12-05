import json
from pathlib import Path

import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import get_analysis_service, get_product_service
from app.core.config import Settings
from app.core.security import get_jwt_verifier
from app.main import app
from app.services.analysis_service import AnalysisService
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService
from tests.integration.test_analysis_and_regression import InMemoryAssessmentRepository
from tests.integration.test_products_endpoint import InMemoryProductRepository
from tests.integration.test_users_endpoints import FakeVerifier, InMemoryUserRepository

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


def _load_fixture(name: str) -> dict:
    return json.loads((FIXTURES_DIR / name).read_text(encoding="utf-8"))


def _make_settings() -> Settings:
    return Settings(
        OPEN_FOOD_FACTS_BASE_URL="https://world.openfoodfacts.org",
        OPEN_FOOD_FACTS_USER_AGENT="FoodIntelligenceTest/1.0 (qa@example.com)",
        OPEN_FOOD_FACTS_TIMEOUT_SECONDS=2.0,
        OPEN_FOOD_FACTS_MAX_RETRIES=1,
        OPEN_FOOD_FACTS_RETRY_BACKOFF_SECONDS=0.0,
        PRODUCT_CACHE_TTL_SECONDS=3600,
        NEGATIVE_CACHE_TTL_SECONDS=600,
    )


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()


def _wire_app(user_repo: InMemoryUserRepository, payload: dict):
    cfg = _make_settings()
    product_repo = InMemoryProductRepository()
    assessment_repo = InMemoryAssessmentRepository()
    in_flight: dict = {}

    def _product_factory():
        http_client = httpx.AsyncClient(
            transport=httpx.MockTransport(lambda req: httpx.Response(200, json=payload))
        )
        off_client = OpenFoodFactsClient(settings=cfg, http_client=http_client)
        return ProductService(repository=product_repo, off_client=off_client, settings=cfg, in_flight=in_flight)

    def _analysis_factory():
        return AnalysisService(
            product_service=_product_factory(),
            assessment_repository=assessment_repo,
            user_repository=user_repo,  # type: ignore[arg-type]
        )

    app.dependency_overrides[get_jwt_verifier] = lambda: FakeVerifier()
    app.dependency_overrides[get_product_service] = _product_factory
    app.dependency_overrides[get_analysis_service] = _analysis_factory
    return assessment_repo


@pytest.mark.asyncio
async def test_authenticated_scan_records_history_and_returns_personalization_without_altering_general(
    async_client: AsyncClient,
):
    user_repo = InMemoryUserRepository()
    user_a, _ = await user_repo.get_or_create_user("supa-user-a", "a@example.com")
    await user_repo.add_allergy(user_a.id, "milk")
    await user_repo.add_allergy(user_a.id, "peanuts")

    assessment_repo = _wire_app(user_repo, _load_fixture("off_full_product.json"))

    # Authenticated scan
    res_auth = await async_client.post(
        "/api/v1/scanner/scan",
        json={"barcode": "3017620422003"},
        headers={"Authorization": "Bearer token-user-a"},
    )
    assert res_auth.status_code == 200
    body_auth = res_auth.json()

    # Scan history recorded for authenticated user
    assert len(user_repo.history) == 1
    assert user_repo.history[0].barcode == "3017620422003"
    assert user_repo.history[0].user_id == user_a.id

    # Personalization matches milk and says no_match_found for peanuts
    pers = {item["allergen"]: item["result"] for item in body_auth["analysis"]["personalization"]["items"]}
    assert pers == {"milk": "match", "peanuts": "no_match_found"}

    # General assessment stored separately must NOT be altered by user allergies
    assert assessment_repo.saved[0]["assessment_json"]["personalization"] is None
    assert assessment_repo.saved[0]["assessment_json"]["assessment"]["status"] == "not_scored"

    # Anonymous scan returns personalization=null and does NOT record scan_history
    res_anon = await async_client.post("/api/v1/scanner/scan", json={"barcode": "3017620422003"})
    assert res_anon.status_code == 200
    assert res_anon.json()["analysis"]["personalization"] is None
    assert len(user_repo.history) == 1


@pytest.mark.asyncio
async def test_authenticated_analysis_with_unknown_allergen_data_returns_cannot_confirm(
    async_client: AsyncClient,
):
    user_repo = InMemoryUserRepository()
    user_a, _ = await user_repo.get_or_create_user("supa-user-a", "a@example.com")
    await user_repo.add_allergy(user_a.id, "peanuts")

    _wire_app(user_repo, _load_fixture("off_empty_nutrition.json"))

    res = await async_client.get(
        "/api/v1/products/96385074/analysis",
        headers={"Authorization": "Bearer token-user-a"},
    )
    assert res.status_code == 200
    items = res.json()["personalization"]["items"]
    assert len(items) == 1
    assert items[0]["allergen"] == "peanuts"
    assert items[0]["result"] == "cannot_confirm"


@pytest.mark.asyncio
async def test_scan_with_invalid_token_returns_401(async_client: AsyncClient):
    user_repo = InMemoryUserRepository()
    _wire_app(user_repo, _load_fixture("off_full_product.json"))

    res = await async_client.post(
        "/api/v1/scanner/scan",
        json={"barcode": "3017620422003"},
        headers={"Authorization": "Bearer bad-token"},
    )
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "unauthorized"
