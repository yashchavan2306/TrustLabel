from unittest.mock import AsyncMock, patch

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check_returns_200_with_unavailable_dbs(async_client: AsyncClient):
    with (
        patch("app.api.v1.endpoints.health.check_mongodb_health", new=AsyncMock(return_value="unavailable")),
        patch("app.api.v1.endpoints.health.check_postgres_health", new=AsyncMock(return_value="unavailable")),
    ):
        response = await async_client.get("/api/v1/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["app_env"] == "development"
    assert data["version"] == "0.1.0"
    assert data["databases"] == {
        "mongodb": "unavailable",
        "postgres": "unavailable",
    }


@pytest.mark.asyncio
async def test_health_check_returns_200_when_both_dbs_ok(async_client: AsyncClient):
    with (
        patch("app.api.v1.endpoints.health.check_mongodb_health", new=AsyncMock(return_value="ok")),
        patch("app.api.v1.endpoints.health.check_postgres_health", new=AsyncMock(return_value="ok")),
    ):
        response = await async_client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["databases"] == {
        "mongodb": "ok",
        "postgres": "ok",
    }


@pytest.mark.asyncio
async def test_health_check_reports_partial_db_availability(async_client: AsyncClient):
    with (
        patch("app.api.v1.endpoints.health.check_mongodb_health", new=AsyncMock(return_value="ok")),
        patch("app.api.v1.endpoints.health.check_postgres_health", new=AsyncMock(return_value="unavailable")),
    ):
        response = await async_client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["databases"] == {
        "mongodb": "ok",
        "postgres": "unavailable",
    }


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
    response = await async_client.get("/api/v1/products/3017620422003/nonexistent-subroute")
    assert response.status_code == 404

    data = response.json()
    assert data["error"]["code"] == "product_not_found"
