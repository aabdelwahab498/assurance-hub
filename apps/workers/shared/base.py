"""Worker contracts. Execution is intentionally NOT implemented in Volume 1."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True, slots=True)
class JobEnvelope:
    """Unit of work dispatched to a worker; mirrors the platform event catalog."""

    job_id: str
    job_type: str
    tenant_id: str
    correlation_id: str
    payload: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class JobOutcome:
    """Normalized worker result surfaced back to the API as an integration event."""

    job_id: str
    succeeded: bool
    message: str = ""
    artifacts: list[str] = field(default_factory=list)


class Worker(ABC):
    """Base contract every worker implements in later volumes."""

    name: str = "worker"
    handles: tuple[str, ...] = ()

    @abstractmethod
    async def execute(self, job: JobEnvelope) -> JobOutcome:
        """Execute a job. Implementations arrive in Volume 3."""
