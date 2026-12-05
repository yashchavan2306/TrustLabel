import json
from datetime import datetime, timezone
from pathlib import Path

import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import get_analysis_service, get_product_service
from app.core.config import Settings
from app.intelligence.intelligence_service import run_product_analysis
from app.main import app
from app.repositories.assessment_repository import AssessmentRepository
from app.schemas.analysis import ProductAnalysisResponse
from app.services.analysis_service import AnalysisService
from app.services.normalization_service import normalize_openfoodfacts_product
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService
from tests.integration.test_products_endpoint import InMemoryProductRepository

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "fixtures"


class InMemoryAssessmentRepository(AssessmentRepository):
    """In-memory assessment store verifying derived analysis is stored separately from products."""

    def __init__(self) -> None:
        super().__init__(session_factory=None)
        self.saved: list[dict] = []

    async def save_assessment(self, barcode: str, analysis: ProductAnalysisResponse, user_id=None):
        self.saved.append(
            {
                "barcode": barcode,
                "user_id": user_id,
                "rule_version": self.format_rule_version(analysis),
                "assessment_json": analysis.model_dump(mode="json"),
            }
        )
        return None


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


@pytest.fixture(autouse=True)
def clear_dependency_overrides():
    yield
    app.dependency_overrides.clear()


def _override_analysis(
    repo: InMemoryProductRepository,
    assessment_repo: InMemoryAssessmentRepository,
    handler,
):
    cfg = _make_settings()
    in_flight: dict = {}

    def _product_factory():
        http_client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        off_client = OpenFoodFactsClient(settings=cfg, http_client=http_client)
        return ProductService(repository=repo, off_client=off_client, settings=cfg, in_flight=in_flight)

    def _analysis_factory():
        return AnalysisService(
            product_service=_product_factory(),
            assessment_repository=assessment_repo,
        )

    app.dependency_overrides[get_product_service] = _product_factory
    app.dependency_overrides[get_analysis_service] = _analysis_factory


@pytest.mark.asyncio
async def test_get_product_analysis_returns_contract_payload_and_stores_assessment_separately(
    async_client: AsyncClient,
):
    repo = InMemoryProductRepository()
    assessment_repo = InMemoryAssessmentRepository()
    payload = _load_fixture("off_full_product.json")

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    _override_analysis(repo, assessment_repo, handler)

    res = await async_client.get("/api/v1/products/3017620422003/analysis")
    assert res.status_code == 200
    parsed = ProductAnalysisResponse.model_validate(res.json())

    assert parsed.assessment.score is None
    assert parsed.assessment.status == "not_scored"
    assert parsed.personalization is None
    assert parsed.processing.classification == "ultra_processed"

    # Stored separately in AssessmentRepository; MongoDB product doc untouched by assessment
    assert len(assessment_repo.saved) == 1
    assert assessment_repo.saved[0]["barcode"] == "3017620422003"
    assert assessment_repo.saved[0]["rule_version"] == "nutrition:1.0|ingredients:1.0|allergens:1.0|processing:1.0"
    assert "3017620422003" in repo.products
    assert not hasattr(repo.products["3017620422003"], "analysis")


@pytest.mark.asyncio
async def test_get_product_analysis_error_codes(async_client: AsyncClient):
    repo = InMemoryProductRepository()
    assessment_repo = InMemoryAssessmentRepository()

    def not_found_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404, json={"status": 0})

    _override_analysis(repo, assessment_repo, not_found_handler)

    bad = await async_client.get("/api/v1/products/invalid-code/analysis")
    assert bad.status_code == 422
    assert bad.json()["error"]["code"] == "invalid_barcode"

    missing = await async_client.get("/api/v1/products/8901491101837/analysis")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "product_not_found"


def test_rule_version_regression_golden_fixtures():
    """Golden fixture regression tests locking deterministic outputs per rule version 1.0."""
    now = datetime(2026, 12, 5, 12, 0, 0, tzinfo=timezone.utc)

    # 1. Full product fixture (Nutella)
    full_doc = normalize_openfoodfacts_product(
        "3017620422003", _load_fixture("off_full_product.json"), now
    )
    full_analysis = run_product_analysis(full_doc)
    assert full_analysis.rule_versions.model_dump() == {
        "nutrition": "1.0",
        "ingredients": "1.0",
        "allergens": "1.0",
        "processing": "1.0",
    }
    assert full_analysis.data_quality.status == "complete"
    assert full_analysis.processing.classification == "ultra_processed"
    assert full_analysis.assessment.score is None
    assert full_analysis.assessment.status == "not_scored"

    nut_by_field = {f.field: f.status for f in full_analysis.nutrition.findings}
    assert nut_by_field["sugars_g"] == "above_threshold"
    assert nut_by_field["fat_g"] == "above_threshold"
    assert nut_by_field["saturated_fat_g"] == "above_threshold"
    assert nut_by_field["sodium_mg"] == "within_threshold"
    assert nut_by_field["salt_g"] == "within_threshold"

    alg_by_name = {f.allergen: f.state for f in full_analysis.allergens.findings}
    assert alg_by_name["milk"] == "contains"
    assert alg_by_name["nuts"] == "contains"
    assert alg_by_name["soybeans"] == "contains"
    assert alg_by_name["peanuts"] == "not_declared"

    # 2. Partial product fixture
    partial_doc = normalize_openfoodfacts_product(
        "8901491101837", _load_fixture("off_partial_product.json"), now
    )
    partial_analysis = run_product_analysis(partial_doc)
    assert partial_analysis.data_quality.status == "partial"
    assert partial_analysis.processing.classification == "insufficient_evidence"
    partial_alg = {f.allergen: f.state for f in partial_analysis.allergens.findings}
    assert partial_alg["milk"] == "may_contain"
    assert partial_alg["peanuts"] == "unknown"

    # 3. Empty nutrition fixture
    empty_doc = normalize_openfoodfacts_product(
        "96385074", _load_fixture("off_empty_nutrition.json"), now
    )
    empty_analysis = run_product_analysis(empty_doc)
    assert empty_analysis.data_quality.status == "poor"
    assert empty_analysis.processing.classification == "insufficient_evidence"
    assert all(f.status == "not_available" for f in empty_analysis.nutrition.findings)
    assert all(f.state == "unknown" for f in empty_analysis.allergens.findings)
