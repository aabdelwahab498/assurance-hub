"""Typed configuration. No secrets, no provider keys in Volume 1."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment-bound settings for the AI platform."""

    model_config = SettingsConfigDict(env_prefix="ASAP_AI_", env_file=".env", extra="ignore")

    app_name: str = "ASAP AI Platform"
    environment: str = "local"
    version: str = "1.0.0"
    log_level: str = "INFO"


@lru_cache
def get_settings() -> Settings:
    """Cached settings accessor used as a FastAPI dependency."""
    return Settings()
