"""Engine adapter interface for VulnRevealer.

v1 runs 100% deterministic local analyzers (`vulnrevealer-deterministic`).
A clean adapter protocol (`SecurityEngineAdapter`) is provided so an external agentic
engine can be connected in a future approved phase without rewriting orchestration,
finding normalization, or reporting.
"""

from __future__ import annotations

import time
from pathlib import Path
from typing import Protocol

from .dedupe_coverage import build_coverage_summary, deduplicate_findings
from .models import (
    CoverageEntry,
    RawFinding,
    ReverificationResult,
    ScanExecutionResult,
    ScanRequest,
    utc_now_iso,
)
from .passive_web_analyzer import HttpFetcher, scan_passive_web_api
from .scope_guard import validate_scan_request
from .static_analyzer import scan_local_code

_CODE_TYPES = frozenset({"repository", "project", "local-code"})
_WEB_TYPES = frozenset({"url", "api", "domain", "application"})


class SecurityEngineAdapter(Protocol):
    """Pluggable scan engine contract."""

    engine_id: str

    def run(self, request: ScanRequest, *, http_fetcher: HttpFetcher | None = None) -> ScanExecutionResult: ...


class VulnRevealerDeterministicAdapter:
    """Default 100% local, zero-LLM deterministic engine."""

    engine_id = "vulnrevealer-deterministic"

    def run(self, request: ScanRequest, *, http_fetcher: HttpFetcher | None = None) -> ScanExecutionResult:
        started_at = utc_now_iso()
        start_perf = time.perf_counter()

        validate_scan_request(request)

        raw_findings: list[RawFinding] = []
        coverage_entries: list[CoverageEntry] = []
        expected_checks: list[str] = []
        requests_sent = 0
        only_rule = request.target_rule_id if request.execution_mode == "reverify" else None

        for target in request.targets:
            ttype = target.type.strip().lower()
            if ttype in _CODE_TYPES:
                expected_checks.extend(
                    [
                        "static.secrets",
                        "static.code_patterns",
                        "static.container_config",
                        "static.app_and_ci_config",
                        "static.dependency_manifests",
                    ]
                )
                f_list, c_list = scan_local_code(
                    Path(target.identifier).resolve(),
                    only_rule_id=only_rule,
                    exclude_non_production=not request.include_non_production,
                )
                raw_findings.extend(f_list)
                coverage_entries.extend(c_list)
            elif ttype in _WEB_TYPES:
                expected_checks.extend(
                    [
                        "passive.web.headers",
                        "passive.api.cors",
                        "passive.auth.cookies",
                        "passive.api.openapi",
                    ]
                )
                f_list, c_list, reqs = scan_passive_web_api(
                    target.identifier,
                    request.authorization,
                    fetcher=http_fetcher,
                    only_rule_id=only_rule,
                )
                raw_findings.extend(f_list)
                coverage_entries.extend(c_list)
                requests_sent += reqs

        deduped = deduplicate_findings(raw_findings)
        coverage = build_coverage_summary(coverage_entries, expected_checks)
        duration_ms = max(1, int((time.perf_counter() - start_perf) * 1000))
        finished_at = utc_now_iso()

        reverification: ReverificationResult | None = None
        if request.execution_mode == "reverify" and request.target_finding_fingerprint:
            still_present = any(f.fingerprint == request.target_finding_fingerprint for f in deduped)
            if not still_present and not coverage.gaps:
                outcome = "passed"
                after = "Targeted re-scan confirmed the baseline finding is no longer reproduced."
            elif still_present:
                outcome = "failed"
                after = "Targeted re-scan reproduced the exact baseline fingerprint; remediation is incomplete."
            else:
                outcome = "needs-review"
                after = f"Re-scan had coverage gaps ({', '.join(coverage.gaps)}); manual verification required."

            reverification = ReverificationResult(
                finding_fingerprint=request.target_finding_fingerprint,
                rule_id=request.target_rule_id,
                reverify_scan_id=request.scan_id,
                outcome=outcome,
                before_summary=f"Baseline finding fingerprint {request.target_finding_fingerprint[:12]} was open.",
                after_summary=after,
                verified_at=finished_at,
            )

        return ScanExecutionResult(
            scan_id=request.scan_id,
            engine=self.engine_id,
            status="completed",
            findings=deduped,
            coverage=coverage,
            requests_sent=requests_sent,
            duration_ms=duration_ms,
            started_at=started_at,
            finished_at=finished_at,
            reverification=reverification,
        )


class ExternalAgenticAdapterSlot:
    """Placeholder slot for connecting an approved external agentic engine in a future phase.

    Intentionally disabled in v1: never installs packages, never invokes external CLIs,
    and never transmits client source code to external services.
    """

    engine_id = "external-agentic-adapter"

    def run(self, request: ScanRequest, *, http_fetcher: HttpFetcher | None = None) -> ScanExecutionResult:
        _ = http_fetcher
        now = utc_now_iso()
        return ScanExecutionResult(
            scan_id=request.scan_id,
            engine=self.engine_id,
            status="failed",
            findings=(),
            coverage=build_coverage_summary((), ()),
            requests_sent=0,
            duration_ms=1,
            started_at=now,
            finished_at=now,
            error=(
                "External agentic adapter is not enabled in VulnRevealer v1. "
                "Use 'vulnrevealer-deterministic' or register an approved local adapter."
            ),
        )


class EngineAdapterRegistry:
    """Registry decoupling scan orchestration from concrete engine implementations."""

    def __init__(self) -> None:
        self._adapters: dict[str, SecurityEngineAdapter] = {}
        self.register(VulnRevealerDeterministicAdapter())
        self.register(ExternalAgenticAdapterSlot())

    def register(self, adapter: SecurityEngineAdapter) -> None:
        self._adapters[adapter.engine_id] = adapter

    def resolve(self, engine_id: str) -> SecurityEngineAdapter:
        adapter = self._adapters.get(engine_id)
        if adapter is None:
            supported = ", ".join(sorted(self._adapters))
            raise ValueError(f"Unknown VulnRevealer engine '{engine_id}'. Supported: {supported}")
        return adapter

    def supported_engines(self) -> tuple[str, ...]:
        return tuple(sorted(self._adapters))
