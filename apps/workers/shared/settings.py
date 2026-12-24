"""Worker host configuration with graceful stdlib fallback when pydantic-settings is absent."""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict

    class WorkerSettings(BaseSettings):
        """Environment-bound worker settings."""

        model_config = SettingsConfigDict(env_prefix="ASAP_WORKER_", extra="ignore")

        host_name: str = "asap-worker-host"
        environment: str = "local"
        concurrency: int = 1
        log_level: str = "INFO"
        default_isolation_mode: str = "restricted-subprocess"
        sandbox_image: str = "asap/vulnrevealer-sandbox:1.0.0"

except ImportError:

    @dataclass(frozen=True, slots=True)
    class WorkerSettings:  # type: ignore[no-redef]
        """Environment-bound worker settings (stdlib fallback; never loads real .env files)."""

        host_name: str = "asap-worker-host"
        environment: str = "local"
        concurrency: int = 1
        log_level: str = "INFO"
        default_isolation_mode: str = "restricted-subprocess"
        sandbox_image: str = "asap/vulnrevealer-sandbox:1.0.0"

        @classmethod
        def from_env(cls) -> WorkerSettings:
            return cls(
                host_name=os.environ.get("ASAP_WORKER_HOST_NAME", "asap-worker-host"),
                environment=os.environ.get("ASAP_WORKER_ENVIRONMENT", "local"),
                concurrency=int(os.environ.get("ASAP_WORKER_CONCURRENCY", "1")),
                log_level=os.environ.get("ASAP_WORKER_LOG_LEVEL", "INFO"),
                default_isolation_mode=os.environ.get(
                    "ASAP_WORKER_DEFAULT_ISOLATION_MODE", "restricted-subprocess"
                ),
                sandbox_image=os.environ.get(
                    "ASAP_WORKER_SANDBOX_IMAGE", "asap/vulnrevealer-sandbox:1.0.0"
                ),
            )


@lru_cache
def get_settings() -> WorkerSettings:
    """Cached worker settings accessor."""
    if hasattr(WorkerSettings, "from_env"):
        return WorkerSettings.from_env()  # type: ignore[return-value]
    return WorkerSettings()
