import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check_returns_200(async_client: AsyncClient):
    response = await async_client.get("/api/v1/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "ok"
    assert data["app_env"] == "development"
    assert data["version"] == "0.1.0"
    assert "databases" in data
    assert data["databases"]["mongodb"] == "unavailable"
    assert data["databases"]["postgres"] == "unavailable"


@pytest.mark.asyncio
async def test_not_found_returns_contract_error_shape(async_client: AsyncClient):
    response = await async_client.get("/api/v1/nonexistent-route")
    assert response.status_code == 404

    data = response.json()
    assert "error" in data
    assert "code" in data["error"]
    assert "message" in data["error"]
    assert "details" in data["error"]
    assert data["error"]["code"] == "not_found"


@pytest.mark.asyncio
async def test_product_not_found_code_mapping(async_client: AsyncClient):
    response = await async_client.get("/api/v1/products/nonexistent")
    assert response.status_code == 404

    data = response.json()
    assert data["error"]["code"] == "product_not_found"

