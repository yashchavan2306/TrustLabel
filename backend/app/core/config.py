import json
from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    APP_ENV: str = "development"
    API_PREFIX: str = "/api/v1"
    PROJECT_NAME: str = "Food Intelligence Platform"
    VERSION: str = "0.1.0"

    # Databases
    MONGODB_URI: str | None = None
    MONGODB_DATABASE: str = "food_intelligence"
    POSTGRES_DATABASE_URL: str | None = None

    # Supabase
    SUPABASE_URL: str | None = None
    SUPABASE_ANON_KEY: str | None = None
    SUPABASE_SERVICE_ROLE_KEY: str | None = None
    SUPABASE_STORAGE_BUCKET: str = "submissions"
    SUPABASE_JWT_AUDIENCE: str = "authenticated"
    SUPABASE_JWKS_CACHE_TTL_SECONDS: int = 3600
    MAX_UPLOAD_IMAGE_BYTES: int = 5 * 1024 * 1024

    # External APIs & Cache
    OPEN_FOOD_FACTS_BASE_URL: str = "https://world.openfoodfacts.org"
    OPEN_FOOD_FACTS_USER_AGENT: str = "FoodIntelligence/1.0 (contact@example.com)"
    OPEN_FOOD_FACTS_TIMEOUT_SECONDS: float = 8.0
    OPEN_FOOD_FACTS_MAX_RETRIES: int = 2
    OPEN_FOOD_FACTS_RETRY_BACKOFF_SECONDS: float = 0.25
    PRODUCT_CACHE_TTL_SECONDS: int = 86400
    NEGATIVE_CACHE_TTL_SECONDS: int = 3600

    # AI Explanation (optional)
    AI_API_KEY: str | None = None
    AI_API_BASE_URL: str = "https://api.openai.com/v1"
    AI_MODEL: str = "gpt-4o-mini"
    AI_TIMEOUT_SECONDS: float = 10.0
    EXPLANATION_CACHE_TTL_SECONDS: int = 86400

    # Rate limiting & error tracking
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_SCAN_PER_MIN: int = 30
    RATE_LIMIT_SEARCH_PER_MIN: int = 60
    RATE_LIMIT_OCR_PER_MIN: int = 10
    RATE_LIMIT_UPLOAD_PER_MIN: int = 15
    RATE_LIMIT_AI_PER_MIN: int = 15
    REDIS_URL: str | None = None
    ERROR_TRACKING_ENABLED: bool = False
    ERROR_TRACKING_DSN: str | None = None

    # Security & CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: str | list[str]) -> list[str]:
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                try:
                    return json.loads(v)
                except json.JSONDecodeError:
                    return [i.strip() for i in v.split(",") if i.strip()]
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return []

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
