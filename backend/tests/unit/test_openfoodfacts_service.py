import httpx
import pytest

from app.core.config import Settings
from app.core.exceptions import AppException
from app.services.openfoodfacts_service import OFF_REQUESTED_FIELDS, OpenFoodFactsClient


def _test_settings(**overrides) -> Settings:
    defaults = {
        "OPEN_FOOD_FACTS_BASE_URL": "https://world.openfoodfacts.org",
        "OPEN_FOOD_FACTS_USER_AGENT": "FoodIntelligenceTest/1.0 (qa@example.com)",
        "OPEN_FOOD_FACTS_TIMEOUT_SECONDS": 2.0,
        "OPEN_FOOD_FACTS_MAX_RETRIES": 2,
        "OPEN_FOOD_FACTS_RETRY_BACKOFF_SECONDS": 0.0,
    }
    defaults.update(overrides)
    return Settings(**defaults)


@pytest.mark.asyncio
async def test_off_client_sends_custom_user_agent_and_fields_on_found():
    captured_request: dict = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured_request["url"] = str(request.url)
        captured_request["user_agent"] = request.headers.get("User-Agent")
        captured_request["fields"] = request.url.params.get("fields")
        return httpx.Response(
            200,
            json={
                "code": "3017620422003",
                "status": 1,
                "product": {
                    "code": "3017620422003",
                    "product_name": "Nutella",
                    "last_modified_t": 1700000000,
                },
            },
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = OpenFoodFactsClient(_test_settings(), http_client=client)
    result = await service.fetch_product("3017620422003")
    await client.aclose()

    assert result is not None
    assert result.product_code == "3017620422003"
    assert result.last_modified is not None
    assert captured_request["user_agent"] == "FoodIntelligenceTest/1.0 (qa@example.com)"
    assert captured_request["fields"] == OFF_REQUESTED_FIELDS
    assert "/api/v2/product/3017620422003.json" in captured_request["url"]


@pytest.mark.asyncio
async def test_off_client_does_not_retry_on_404():
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(404, json={"status": 0, "status_verbose": "product not found"})

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = OpenFoodFactsClient(_test_settings(), http_client=client)
    result = await service.fetch_product("8901491101837")
    await client.aclose()

    assert result is None
    assert calls == 1


@pytest.mark.asyncio
async def test_off_client_returns_none_on_status_zero():
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={"code": "8901491101837", "status": 0})

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = OpenFoodFactsClient(_test_settings(), http_client=client)
    result = await service.fetch_product("8901491101837")
    await client.aclose()

    assert result is None
    assert calls == 1


@pytest.mark.asyncio
async def test_off_client_retries_on_timeout_then_raises_source_unavailable():
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        raise httpx.ReadTimeout("timed out")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = OpenFoodFactsClient(_test_settings(OPEN_FOOD_FACTS_MAX_RETRIES=2), http_client=client)

    with pytest.raises(AppException) as exc_info:
        await service.fetch_product("3017620422003")
    await client.aclose()

    assert calls == 3
    assert exc_info.value.code == "source_unavailable"
    assert exc_info.value.status_code == 502


@pytest.mark.asyncio
async def test_off_client_retries_transient_503_and_recovers():
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        if calls < 2:
            return httpx.Response(503)
        return httpx.Response(
            200,
            json={"code": "3017620422003", "status": 1, "product": {"product_name": "Recovered"}},
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = OpenFoodFactsClient(_test_settings(), http_client=client)
    result = await service.fetch_product("3017620422003")
    await client.aclose()

    assert calls == 2
    assert result is not None
    assert result.raw_payload["product"]["product_name"] == "Recovered"


@pytest.mark.asyncio
async def test_off_client_raises_rate_limited_on_429():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429)

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    service = OpenFoodFactsClient(_test_settings(), http_client=client)

    with pytest.raises(AppException) as exc_info:
        await service.fetch_product("3017620422003")
    await client.aclose()

    assert exc_info.value.code == "rate_limited"
    assert exc_info.value.status_code == 429
