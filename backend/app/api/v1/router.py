from fastapi import APIRouter

from app.api.v1.endpoints import health, products, scanner, submissions, users

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(products.router, tags=["products"])
api_router.include_router(scanner.router, tags=["scanner"])
api_router.include_router(users.router)
api_router.include_router(submissions.router)
