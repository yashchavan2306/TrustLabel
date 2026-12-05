import uuid
from datetime import datetime, timezone

import pytest
from httpx import AsyncClient

from app.api.v1.endpoints.users import get_user_repository, get_user_service
from app.core.exceptions import AppException
from app.core.security import AuthenticatedClaims, get_jwt_verifier
from app.main import app
from app.models.user import ScanHistory, User, UserProfile
from app.schemas.product import (
    InternalDataQuality,
    NormalizedProductDocument,
    ProductDetail,
    ProductProvenance,
)
from app.schemas.user import (
    DietaryPreferenceInput,
    DietaryPreferenceItem,
    UserAllergyResponse,
    UserProfileResponse,
)
from app.services.user_service import UserService
from tests.integration.test_products_endpoint import InMemoryProductRepository


class InMemoryUserRepository:
    """In-memory stand-in implementing UserRepository contract for integration tests."""

    def __init__(self) -> None:
        self.users_by_auth: dict[str, User] = {}
        self.profiles_by_uid: dict[uuid.UUID, UserProfile] = {}
        self.allergen_ref: dict[str, str] = {
            "peanuts": "Peanuts",
            "milk": "Milk",
            "gluten": "Gluten",
        }
        self.allergies: dict[uuid.UUID, tuple[uuid.UUID, UserAllergyResponse]] = {}
        self.preferences: dict[uuid.UUID, list[DietaryPreferenceItem]] = {}
        self.history: list[ScanHistory] = []

    async def get_or_create_user(self, auth_user_id: str, email: str | None = None):
        now = datetime.now(timezone.utc)
        user = self.users_by_auth.get(auth_user_id)
        if user is None:
            user = User(id=uuid.uuid4(), auth_user_id=auth_user_id, email=email, created_at=now, updated_at=now)
            self.users_by_auth[auth_user_id] = user
            self.profiles_by_uid[user.id] = UserProfile(user_id=user.id, created_at=now, updated_at=now)
        return user, self.profiles_by_uid[user.id]

    async def get_profile_response(self, user: User, profile: UserProfile) -> UserProfileResponse:
        return UserProfileResponse(
            id=user.id,
            auth_user_id=user.auth_user_id,
            email=user.email,
            display_name=profile.display_name,
            dietary_goal=profile.dietary_goal,
            created_at=user.created_at,
            updated_at=profile.updated_at,
        )

    async def update_profile(self, user: User, profile: UserProfile, display_name, dietary_goal):
        profile.display_name = display_name
        profile.dietary_goal = dietary_goal
        profile.updated_at = datetime.now(timezone.utc)
        return await self.get_profile_response(user, profile)

    async def list_allergies(self, user_id: uuid.UUID) -> list[UserAllergyResponse]:
        return [item for owner_id, item in self.allergies.values() if owner_id == user_id]

    async def add_allergy(self, user_id: uuid.UUID, allergen_id: str) -> UserAllergyResponse:
        if allergen_id not in self.allergen_ref:
            raise AppException(code="validation_error", message="Unknown allergen.", status_code=422)
        if any(a.allergen_id == allergen_id for a in await self.list_allergies(user_id)):
            raise AppException(code="conflict", message="Already declared.", status_code=409)
        aid = uuid.uuid4()
        item = UserAllergyResponse(
            id=aid,
            allergen_id=allergen_id,
            canonical_name=self.allergen_ref[allergen_id],
            created_at=datetime.now(timezone.utc),
        )
        self.allergies[aid] = (user_id, item)
        return item

    async def delete_allergy(self, user_id: uuid.UUID, allergy_id: uuid.UUID) -> None:
        record = self.allergies.get(allergy_id)
        if record is None:
            raise AppException(code="not_found", message="Not found.", status_code=404)
        owner_id, _ = record
        if owner_id != user_id:
            raise AppException(code="forbidden", message="Cross-user access denied.", status_code=403)
        self.allergies.pop(allergy_id)

    async def list_preferences(self, user_id: uuid.UUID) -> list[DietaryPreferenceItem]:
        return list(self.preferences.get(user_id, []))

    async def replace_preferences(self, user_id: uuid.UUID, preferences: list[DietaryPreferenceInput]):
        items = [
            DietaryPreferenceItem(
                id=uuid.uuid4(),
                preference_type=p.preference_type,
                preference_value=p.preference_value,
            )
            for p in preferences
        ]
        self.preferences[user_id] = items
        return items

    async def record_scan_history(self, user_id: uuid.UUID, barcode: str, product_name_snapshot=None):
        row = ScanHistory(
            id=uuid.uuid4(),
            user_id=user_id,
            barcode=barcode,
            scanned_at=datetime.now(timezone.utc),
            product_name_snapshot=product_name_snapshot,
        )
        self.history.append(row)
        return row

    async def list_scan_history(self, user_id: uuid.UUID, page: int = 1, page_size: int = 20):
        user_rows = [r for r in self.history if r.user_id == user_id]
        user_rows.sort(key=lambda r: r.scanned_at, reverse=True)
        start = (page - 1) * page_size
        return user_rows[start : start + page_size], len(user_rows)


class FakeVerifier:
    async def verify_token(self, token: str) -> AuthenticatedClaims:
        if token == "token-user-a":
            return AuthenticatedClaims(auth_user_id="supa-user-a", email="a@example.com")
        if token == "token-user-b":
            return AuthenticatedClaims(auth_user_id="supa-user-b", email="b@example.com")
        raise AppException(code="unauthorized", message="Invalid token.", status_code=401)


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()


def _setup_user_overrides(user_repo: InMemoryUserRepository, product_repo: InMemoryProductRepository | None = None):
    app.dependency_overrides[get_jwt_verifier] = lambda: FakeVerifier()
    app.dependency_overrides[get_user_repository] = lambda: user_repo
    app.dependency_overrides[get_user_service] = lambda: UserService(
        user_repo=user_repo,  # type: ignore[arg-type]
        product_repo=product_repo,
    )


@pytest.mark.asyncio
async def test_user_routes_reject_unauthenticated_and_invalid_tokens(async_client: AsyncClient):
    _setup_user_overrides(InMemoryUserRepository())

    for method, path in [
        ("GET", "/api/v1/users/me"),
        ("PUT", "/api/v1/users/me"),
        ("GET", "/api/v1/users/me/allergies"),
        ("POST", "/api/v1/users/me/allergies"),
        ("DELETE", f"/api/v1/users/me/allergies/{uuid.uuid4()}"),
        ("GET", "/api/v1/users/me/preferences"),
        ("PUT", "/api/v1/users/me/preferences"),
        ("GET", "/api/v1/users/me/history"),
    ]:
        res_no_auth = await async_client.request(method, path)
        assert res_no_auth.status_code == 401
        assert res_no_auth.json()["error"]["code"] == "unauthorized"

        res_bad_auth = await async_client.request(
            method,
            path,
            headers={"Authorization": "Bearer invalid-token"},
        )
        assert res_bad_auth.status_code == 401
        assert res_bad_auth.json()["error"]["code"] == "unauthorized"


@pytest.mark.asyncio
async def test_user_profile_allergies_preferences_and_cross_user_ownership(async_client: AsyncClient):
    repo = InMemoryUserRepository()
    _setup_user_overrides(repo)
    headers_a = {"Authorization": "Bearer token-user-a"}
    headers_b = {"Authorization": "Bearer token-user-b"}

    # Idempotent first sign-in user creation
    me1 = await async_client.get("/api/v1/users/me", headers=headers_a)
    me2 = await async_client.get("/api/v1/users/me", headers=headers_a)
    assert me1.status_code == 200
    assert me1.json()["id"] == me2.json()["id"]
    assert me1.json()["auth_user_id"] == "supa-user-a"

    # Update profile
    upd = await async_client.put(
        "/api/v1/users/me",
        json={"display_name": "Alex", "dietary_goal": "lower_sugar"},
        headers=headers_a,
    )
    assert upd.status_code == 200
    assert upd.json()["display_name"] == "Alex"
    assert upd.json()["dietary_goal"] == "lower_sugar"

    # Add allergy validated against allergen_reference
    bad_allergy = await async_client.post(
        "/api/v1/users/me/allergies",
        json={"allergen_id": "unknown_ingredient"},
        headers=headers_a,
    )
    assert bad_allergy.status_code == 422

    add_a = await async_client.post(
        "/api/v1/users/me/allergies",
        json={"allergen_id": "peanuts"},
        headers=headers_a,
    )
    assert add_a.status_code == 201
    allergy_id = add_a.json()["id"]

    dup_a = await async_client.post(
        "/api/v1/users/me/allergies",
        json={"allergen_id": "peanuts"},
        headers=headers_a,
    )
    assert dup_a.status_code == 409

    # Cross-user access denied: User B cannot see or delete User A's allergy
    list_b = await async_client.get("/api/v1/users/me/allergies", headers=headers_b)
    assert list_b.status_code == 200
    assert list_b.json()["items"] == []

    del_b = await async_client.delete(f"/api/v1/users/me/allergies/{allergy_id}", headers=headers_b)
    assert del_b.status_code == 403
    assert del_b.json()["error"]["code"] == "forbidden"

    # Owner deletes their own allergy
    del_a = await async_client.delete(f"/api/v1/users/me/allergies/{allergy_id}", headers=headers_a)
    assert del_a.status_code == 204

    # Preferences replace & read
    pref_put = await async_client.put(
        "/api/v1/users/me/preferences",
        json={
            "preferences": [
                {"preference_type": "diet", "preference_value": "vegetarian"},
                {"preference_type": "ingredient_avoidance", "preference_value": "palm_oil"},
            ]
        },
        headers=headers_a,
    )
    assert pref_put.status_code == 200
    assert len(pref_put.json()["items"]) == 2


@pytest.mark.asyncio
async def test_user_scan_history_is_paginated_and_enriched(async_client: AsyncClient):
    user_repo = InMemoryUserRepository()
    product_repo = InMemoryProductRepository()
    now = datetime.now(timezone.utc)
    await product_repo.upsert_product(
        NormalizedProductDocument(
            id="3017620422003",
            product=ProductDetail(
                barcode="3017620422003",
                name="Nutella",
                brand="Ferrero",
                image_url="https://example.com/nutella.jpg",
            ),
            source=ProductProvenance(product_code="3017620422003", fetched_at=now),
            data_quality=InternalDataQuality(status="partial", missing_fields=[]),
        )
    )
    _setup_user_overrides(user_repo, product_repo=product_repo)

    user_a, _ = await user_repo.get_or_create_user("supa-user-a", "a@example.com")
    await user_repo.record_scan_history(user_a.id, "3017620422003", "Nutella")
    await user_repo.record_scan_history(user_a.id, "8901491101837", "Masala Chips")
    await user_repo.record_scan_history(user_a.id, "96385074", "Crackers")

    res = await async_client.get(
        "/api/v1/users/me/history?page=1&page_size=2",
        headers={"Authorization": "Bearer token-user-a"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["page"] == 1
    assert body["page_size"] == 2
    assert body["total"] == 3
    assert len(body["items"]) == 2

    res_p2 = await async_client.get(
        "/api/v1/users/me/history?page=2&page_size=2",
        headers={"Authorization": "Bearer token-user-a"},
    )
    assert res_p2.status_code == 200
    assert len(res_p2.json()["items"]) == 1
    assert res_p2.json()["items"][0]["brand"] == "Ferrero"
    assert res_p2.json()["items"][0]["image_url"] == "https://example.com/nutella.jpg"
