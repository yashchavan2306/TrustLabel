import httpx
import pytest

from app.core.config import Settings
from app.intelligence.explanation_service import ExplanationService, is_explanation_safe
from app.intelligence.intelligence_service import run_product_analysis
from app.intelligence.personalization_service import (
    PersonalizationItem,
    PersonalizationResult,
)
from app.schemas.product import (
    ProductAllergens,
    ProductDetail,
    ProductIngredients,
    ProductNutrition,
)
from app.services.explanation_cache import ExplanationCache


def _sample_product(barcode: str = "3017620422003", unknown_allergens: bool = False) -> ProductDetail:
    return ProductDetail(
        barcode=barcode,
        name="Example Cereal",
        brand="Morning Brand",
        ingredients=ProductIngredients(source_text="Oats, sugar", normalized=[]),
        nutrition=ProductNutrition(basis="100g", sugars_g=14.0),
        allergens=ProductAllergens(
            declared=[] if unknown_allergens else ["en:gluten"],
            traces=[],
            unknown=unknown_allergens,
        ),
    )


@pytest.mark.asyncio
async def test_explanation_works_without_ai_key_and_mentions_data_gaps():
    product = _sample_product(unknown_allergens=True)
    analysis = run_product_analysis(product)
    service = ExplanationService(settings=Settings(AI_API_KEY=None), cache=ExplanationCache())

    res = await service.explain(product, analysis)
    assert res.source == "deterministic"
    assert res.cached is False
    assert res.data_gaps_noted
    assert "Data gaps" in res.explanation
    assert "14.0" in res.explanation
    assert is_explanation_safe(res.explanation, res.data_gaps_noted)


@pytest.mark.asyncio
async def test_explanation_rejects_unsafe_llm_claims_and_falls_back():
    product = _sample_product(unknown_allergens=True)
    analysis = run_product_analysis(product)

    def unsafe_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [
                    {"message": {"content": "This cereal is completely allergen-free and safe for you!"}}
                ]
            },
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(unsafe_handler))
    service = ExplanationService(
        settings=Settings(AI_API_KEY="test-key"),
        cache=ExplanationCache(),
        http_client=client,
    )

    res = await service.explain(product, analysis)
    await client.aclose()

    assert res.source == "deterministic"
    assert "allergen-free" not in res.explanation.lower()
    assert "Data gaps" in res.explanation


@pytest.mark.asyncio
async def test_explanation_caching_separates_rule_versions_and_users():
    llm_calls = 0

    def ok_handler(request: httpx.Request) -> httpx.Response:
        nonlocal llm_calls
        llm_calls += 1
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": "Sugars are above the configured threshold. Some nutrition fields are missing."
                        }
                    }
                ]
            },
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(ok_handler))
    cache = ExplanationCache(ttl_seconds=3600)
    service = ExplanationService(
        settings=Settings(AI_API_KEY="test-key"),
        cache=cache,
        http_client=client,
    )

    product = _sample_product(unknown_allergens=False)
    analysis_v1 = run_product_analysis(product)

    # 1. General explanation caches by (barcode, rule_versions)
    g1 = await service.explain(product, analysis_v1, user_id=None)
    g2 = await service.explain(product, analysis_v1, user_id=None)
    assert g1.source == "llm"
    assert g1.cached is False
    assert g2.cached is True
    assert llm_calls == 1

    # 2. Rule version change misses cache
    analysis_v2 = analysis_v1.model_copy(
        update={"rule_versions": analysis_v1.rule_versions.model_copy(update={"nutrition": "2.0"})}
    )
    g3 = await service.explain(product, analysis_v2, user_id=None)
    assert g3.cached is False
    assert llm_calls == 2

    # 3. Personalized explanations are keyed per user_id and NEVER shared
    pers_a = analysis_v1.model_copy(
        update={
            "personalization": PersonalizationResult(
                items=[PersonalizationItem(allergen="gluten", result="match", evidence=["Declared"])]
            )
        }
    )
    p_user_a = await service.explain(product, pers_a, user_id="user-a")
    p_user_b = await service.explain(product, pers_a, user_id="user-b")
    assert p_user_a.cached is False
    assert p_user_b.cached is False
    assert llm_calls == 4
    await client.aclose()
