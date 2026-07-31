"""Worker host configuration. No broker or database is connected in Volume 1."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class WorkerSettings(BaseSettings):
    """Environment-bound worker settings."""

    model_config = SettingsConfigDict(env_prefix="ASAP_WORKER_", env_file=".env", extra="ignore")

    host_name: str = "asap-worker-host"
    environment: str = "local"
    concurrency: int = 1
    log_level: str = "INFO"


@lru_cache
def get_settings() -> WorkerSettings:
    """Cached worker settings accessor."""
    return WorkerSettings()
