import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import (
    get_optional_user_repository,
    get_product_repository,
    get_product_service,
)
from app.core.config import Settings
from app.core.security import get_jwt_verifier
from app.main import app
from app.schemas.product import ProductAllergens, ProductNutrition
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService
from tests.integration.test_search_and_compare import (
    SearchableInMemoryProductRepository,
    _make_doc,
)
from tests.integration.test_users_endpoints import FakeVerifier, InMemoryUserRepository


def _wire_alternatives(
    product_repo: SearchableInMemoryProductRepository,
    user_repo: InMemoryUserRepository | None = None,
):
    cfg = Settings(
        OPEN_FOOD_FACTS_BASE_URL="https://world.openfoodfacts.org",
        OPEN_FOOD_FACTS_USER_AGENT="FoodIntelligenceTest/1.0 (qa@example.com)",
        PRODUCT_CACHE_TTL_SECONDS=86400,
    )

    def _service():
        http_client = httpx.AsyncClient(
            transport=httpx.MockTransport(lambda req: httpx.Response(404, json={"status": 0}))
        )
        return ProductService(
            repository=product_repo,
            off_client=OpenFoodFactsClient(settings=cfg, http_client=http_client),
            settings=cfg,
            in_flight={},
        )

    async def _opt_user_repo():
        yield user_repo

    app.dependency_overrides[get_product_repository] = lambda: product_repo
    app.dependency_overrides[get_product_service] = _service
    app.dependency_overrides[get_optional_user_repository] = _opt_user_repo
    app.dependency_overrides[get_jwt_verifier] = lambda: FakeVerifier()


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_alternatives_ranks_same_category_and_respects_user_allergies_and_unknown(
    async_client: AsyncClient,
):
    product_repo = SearchableInMemoryProductRepository()
    user_repo = InMemoryUserRepository()

    # Target product: high sugar & sodium cereal
    await product_repo.upsert_product(
        _make_doc(
            "3017620422003",
            "Sweet Cereal",
            "Brand A",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", sugars_g=20.0, saturated_fat_g=3.0, sodium_mg=400.0),
            ingredients_text="Oats, Sugar, Salt",
            allergens=ProductAllergens(declared=[], traces=[], unknown=False),
        )
    )
    # Candidate 1: lower sugar & sodium, BUT peanut allergen is UNKNOWN -> must be excluded for peanut-allergic user!
    await product_repo.upsert_product(
        _make_doc(
            "8901491101837",
            "Low Sugar Cereal (Unknown Allergens)",
            "Brand B",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", sugars_g=2.0, saturated_fat_g=1.0, sodium_mg=50.0),
            ingredients_text="Oats, Salt",
            allergens=ProductAllergens(declared=[], traces=[], unknown=True),
        )
    )
    # Candidate 2: lower sugar & sodium, peanuts NOT declared -> eligible!
    await product_repo.upsert_product(
        _make_doc(
            "8901058851236",
            "Verified Low Sugar Oats",
            "Brand C",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", sugars_g=5.0, saturated_fat_g=1.5, sodium_mg=150.0),
            ingredients_text="Oats, Salt",
            allergens=ProductAllergens(declared=[], traces=[], unknown=False),
        )
    )
    # Candidate 3: different category -> excluded
    await product_repo.upsert_product(
        _make_doc(
            "96385074",
            "Low Sugar Soup",
            "Brand D",
            ["Soups"],
            ProductNutrition(basis="100g", sugars_g=1.0, sodium_mg=100.0),
            ingredients_text="Tomatoes, Salt",
            allergens=ProductAllergens(declared=[], traces=[], unknown=False),
        )
    )
    # Candidate 4: incompatible basis (serving) -> excluded
    await product_repo.upsert_product(
        _make_doc(
            "8901063010017",
            "Serving Basis Cereal",
            "Brand E",
            ["Breakfast cereals"],
            ProductNutrition(basis="serving", sugars_g=1.0),
            ingredients_text="Oats",
            allergens=ProductAllergens(declared=[], traces=[], unknown=False),
        )
    )

    user_a, _ = await user_repo.get_or_create_user("supa-user-a", "a@example.com")
    await user_repo.add_allergy(user_a.id, "peanuts")

    _wire_alternatives(product_repo, user_repo=user_repo)

    # Authenticated peanut-allergic user: Candidate 1 (unknown allergens) MUST be filtered out!
    res_auth = await async_client.get(
        "/api/v1/products/3017620422003/alternatives",
        headers={"Authorization": "Bearer token-user-a"},
    )
    assert res_auth.status_code == 200
    items_auth = res_auth.json()["items"]
    assert [i["product"]["barcode"] for i in items_auth] == ["8901058851236"]
    assert "sugars" in items_auth[0]["reason"].lower()
    assert "peanuts" in items_auth[0]["reason"].lower()

    # Anonymous user: both same-category/same-basis improvements appear, ranked by # of improvements
    res_anon = await async_client.get("/api/v1/products/3017620422003/alternatives")
    assert res_anon.status_code == 200
    barcodes_anon = [i["product"]["barcode"] for i in res_anon.json()["items"]]
    assert "8901491101837" in barcodes_anon
    assert "8901058851236" in barcodes_anon
    assert "96385074" not in barcodes_anon
    assert "8901063010017" not in barcodes_anon
