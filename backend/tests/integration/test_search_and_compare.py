from datetime import datetime, timezone

import httpx
import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.products import get_product_repository, get_product_service
from app.core.config import Settings
from app.main import app
from app.schemas.product import (
    InternalDataQuality,
    NormalizedProductDocument,
    ProductAllergens,
    ProductDetail,
    ProductIngredients,
    ProductNutrition,
    ProductProvenance,
)
from app.services.openfoodfacts_service import OpenFoodFactsClient
from app.services.product_service import ProductService
from tests.integration.test_products_endpoint import InMemoryProductRepository


class SearchableInMemoryProductRepository(InMemoryProductRepository):
    """Extends InMemoryProductRepository with deterministic text search and category lookup."""

    async def search_products(self, query: str, page: int = 1, page_size: int = 20):
        q = query.lower()
        matches = [
            doc
            for doc in self.products.values()
            if q in (doc.product.name or "").lower()
            or q in (doc.product.brand or "").lower()
            or any(q in c.lower() for c in doc.product.categories)
        ]
        matches.sort(key=lambda d: d.id)
        start = (page - 1) * page_size
        return matches[start : start + page_size], len(matches)

    async def find_products_by_categories(self, categories: list[str], exclude_barcode: str, limit: int = 50):
        wanted = {c.strip().lower() for c in categories if c.strip()}
        return [
            doc
            for doc in self.products.values()
            if doc.id != exclude_barcode
            and (wanted & {c.strip().lower() for c in doc.product.categories})
        ][:limit]


def _make_doc(
    barcode: str,
    name: str,
    brand: str,
    categories: list[str],
    nutrition: ProductNutrition,
    ingredients_text: str | None = "Whole grain oats, sugar",
    allergens: ProductAllergens | None = None,
) -> NormalizedProductDocument:
    return NormalizedProductDocument(
        id=barcode,
        product=ProductDetail(
            barcode=barcode,
            name=name,
            brand=brand,
            categories=categories,
            ingredients=ProductIngredients(source_text=ingredients_text, normalized=[]),
            nutrition=nutrition,
            allergens=allergens or ProductAllergens(declared=[], traces=[], unknown=False),
        ),
        source=ProductProvenance(
            product_code=barcode,
            fetched_at=datetime.now(timezone.utc),
        ),
        data_quality=InternalDataQuality(status="partial", missing_fields=[]),
    )


def _wire_repo(repo: SearchableInMemoryProductRepository):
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
            repository=repo,
            off_client=OpenFoodFactsClient(settings=cfg, http_client=http_client),
            settings=cfg,
            in_flight={},
        )

    app.dependency_overrides[get_product_repository] = lambda: repo
    app.dependency_overrides[get_product_service] = _service


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_search_products_paginates_and_rejects_blank_query(async_client: AsyncClient):
    repo = SearchableInMemoryProductRepository()
    await repo.upsert_product(
        _make_doc(
            "3017620422003",
            "Oat Flakes Classic",
            "Morning Brand",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", sugars_g=14.0),
        )
    )
    await repo.upsert_product(
        _make_doc(
            "8901491101837",
            "Oat Granola Crunch",
            "Morning Brand",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", sugars_g=8.0),
        )
    )
    await repo.upsert_product(
        _make_doc(
            "96385074",
            "Tomato Soup",
            "Chef Co",
            ["Soups"],
            ProductNutrition(basis="100ml", sugars_g=3.0),
        )
    )
    _wire_repo(repo)

    res = await async_client.get("/api/v1/products/search?q=oat&page=1&page_size=1")
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 2
    assert body["page"] == 1
    assert body["page_size"] == 1
    assert len(body["items"]) == 1

    blank = await async_client.get("/api/v1/products/search?q=%20%20")
    assert blank.status_code == 422
    assert blank.json()["error"]["code"] == "validation_error"


@pytest.mark.asyncio
async def test_compare_comparable_products_preserves_missing_nulls_and_separates_findings(
    async_client: AsyncClient,
):
    repo = SearchableInMemoryProductRepository()
    await repo.upsert_product(
        _make_doc(
            "3017620422003",
            "Flakes A",
            "Brand A",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", energy_kcal=365.0, sugars_g=14.0, sodium_mg=380.0),
            ingredients_text="Whole grain wheat, Sugar, Salt",
            allergens=ProductAllergens(declared=["en:gluten"], traces=[], unknown=False),
        )
    )
    await repo.upsert_product(
        _make_doc(
            "8901491101837",
            "Flakes B",
            "Brand B",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", energy_kcal=340.0, sugars_g=4.5, sodium_mg=None),
            ingredients_text="Oats, Sugar",
            allergens=ProductAllergens(declared=[], traces=["en:peanuts"], unknown=False),
        )
    )
    _wire_repo(repo)

    res = await async_client.post(
        "/api/v1/products/compare",
        json={"barcodes": ["3017620422003", "8901491101837"]},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["comparable"] is True
    assert body["basis"] == "100g"
    assert body["reason"] is None

    sodium_row = next(r for r in body["rows"] if r["metric"] == "sodium_mg")
    assert sodium_row["values"]["3017620422003"] == 380.0
    assert sodium_row["values"]["8901491101837"] is None

    assert any("9.5 g higher sugars" in d for d in body["differences"])
    assert any("missing for product 8901491101837" in d for d in body["differences"])
    # Never declare a universal winner
    joined_diffs = " ".join(body["differences"]).lower()
    assert "winner" not in joined_diffs
    assert "best" not in joined_diffs
    assert "healthier" not in joined_diffs

    # Allergen and ingredient findings kept separate
    assert len(body["allergen_findings"]) == 2
    assert len(body["ingredient_summary"]) == 2


@pytest.mark.asyncio
async def test_compare_rejects_different_categories_or_bases_as_non_comparable(
    async_client: AsyncClient,
):
    repo = SearchableInMemoryProductRepository()
    await repo.upsert_product(
        _make_doc(
            "3017620422003",
            "Cereal",
            "Brand A",
            ["Breakfast cereals"],
            ProductNutrition(basis="100g", sugars_g=14.0),
        )
    )
    await repo.upsert_product(
        _make_doc(
            "8901491101837",
            "Soda",
            "Brand B",
            ["Beverages"],
            ProductNutrition(basis="100ml", sugars_g=10.0),
        )
    )
    await repo.upsert_product(
        _make_doc(
            "96385074",
            "Cereal Per Serving",
            "Brand C",
            ["Breakfast cereals"],
            ProductNutrition(basis="serving", sugars_g=5.0),
        )
    )
    _wire_repo(repo)

    diff_cat = await async_client.post(
        "/api/v1/products/compare",
        json={"barcodes": ["3017620422003", "8901491101837"]},
    )
    assert diff_cat.status_code == 200
    assert diff_cat.json()["comparable"] is False
    assert diff_cat.json()["rows"] == []
    assert "category" in diff_cat.json()["reason"].lower()

    diff_basis = await async_client.post(
        "/api/v1/products/compare",
        json={"barcodes": ["3017620422003", "96385074"]},
    )
    assert diff_basis.status_code == 200
    assert diff_basis.json()["comparable"] is False
    assert diff_basis.json()["rows"] == []
    assert "incompatible bases" in diff_basis.json()["reason"].lower()
