from typing import Literal

from pydantic import BaseModel


class DatabasesHealth(BaseModel):
    mongodb: Literal["ok", "unavailable"] = "unavailable"
    postgres: Literal["ok", "unavailable"] = "unavailable"


class HealthResponse(BaseModel):
    status: str = "ok"
    app_env: str
    version: str = "0.1.0"
    databases: DatabasesHealth
