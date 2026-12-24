"""VulnRevealer deterministic security scanning engine package."""

from .adapters import EngineAdapterRegistry, ExternalAgenticAdapterSlot, VulnRevealerDeterministicAdapter
from .models import (
    CoverageEntry,
    CoverageSummary,
    RawFinding,
    ReverificationResult,
    ScanAuthorization,
    ScanExecutionResult,
    ScanRequest,
    ScanTarget,
    compute_fingerprint,
)
from .sandbox import DockerSandboxBackend, RestrictedSubprocessBackend
from .scope_guard import ScopeViolationError, is_forbidden_host, validate_scan_request
from .worker import VulnRevealerWorker

__all__ = [
    "CoverageEntry",
    "CoverageSummary",
    "DockerSandboxBackend",
    "EngineAdapterRegistry",
    "ExternalAgenticAdapterSlot",
    "RawFinding",
    "RestrictedSubprocessBackend",
    "ReverificationResult",
    "ScanAuthorization",
    "ScanExecutionResult",
    "ScanRequest",
    "ScanTarget",
    "ScopeViolationError",
    "VulnRevealerDeterministicAdapter",
    "VulnRevealerWorker",
    "compute_fingerprint",
    "is_forbidden_host",
    "validate_scan_request",
]
