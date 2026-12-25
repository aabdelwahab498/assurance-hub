"""Canonical domain models for the VulnRevealer scanning engine."""

from __future__ import annotations

import hashlib
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from typing import Any, Literal

Severity = Literal["critical", "high", "medium", "low", "info"]
ExecutionMode = Literal["static-code", "passive-web-api", "hybrid-safe", "reverify"]
IsolationMode = Literal["restricted-subprocess", "docker-sandbox"]
ReportLanguage = Literal["ar", "en"]
CoverageOutcome = Literal[
    "finding-reported",
    "no-issue-found",
    "ruled-out",
    "not-applicable",
    "needs-review",
    "skipped",
]


def utc_now_iso() -> str:
    return datetime.now(UTC).isoformat()


def compute_fingerprint(rule_id: str, location: str, cwe: str | None = None) -> str:
    canonical = f"{rule_id.strip().lower()}|{location.strip().lower()}|{(cwe or '').strip().upper()}"
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


@dataclass(frozen=True, slots=True)
class ScanTarget:
    label: str
    type: str
    identifier: str


@dataclass(frozen=True, slots=True)
class ScanAuthorization:
    authorized_by: str
    scope_statement: str
    allowed_hosts: tuple[str, ...] = ()
    allowed_paths: tuple[str, ...] = ()
    confirmed_at: str = field(default_factory=utc_now_iso)
    reference_ticket: str | None = None


@dataclass(frozen=True, slots=True)
class ScanRequest:
    scan_id: str
    tenant_id: str
    name: str
    targets: tuple[ScanTarget, ...]
    authorization: ScanAuthorization
    engine: str = "vulnrevealer-deterministic"
    execution_mode: ExecutionMode = "hybrid-safe"
    isolation_mode: IsolationMode = "restricted-subprocess"
    report_language: ReportLanguage = "ar"
    domains: tuple[str, ...] = ("web", "api", "secrets", "configuration", "dependency")
    timeout_seconds: int = 120
    baseline_scan_id: str | None = None
    target_finding_fingerprint: str | None = None
    target_rule_id: str | None = None
    include_non_production: bool = False


@dataclass(frozen=True, slots=True)
class RawFinding:
    rule_id: str
    title: str
    description: str
    domain: str
    category: str
    severity: Severity
    location: str
    cwe: str | None = None
    owasp: str | None = None
    cvss_score: float = 0.0
    confidence: Literal["high", "medium", "low"] = "high"
    file_path: str | None = None
    line_number: int | None = None
    url: str | None = None
    evidence_summary: str = ""
    remediation_steps: str = ""
    counterevidence: str | None = None
    redacted: bool = True
    engine: str = "vulnrevealer-deterministic"
    fingerprint: str = ""

    def with_fingerprint(self) -> RawFinding:
        fp = self.fingerprint or compute_fingerprint(self.rule_id, self.location, self.cwe)
        return RawFinding(
            rule_id=self.rule_id,
            title=self.title,
            description=self.description,
            domain=self.domain,
            category=self.category,
            severity=self.severity,
            location=self.location,
            cwe=self.cwe,
            owasp=self.owasp,
            cvss_score=self.cvss_score,
            confidence=self.confidence,
            file_path=self.file_path,
            line_number=self.line_number,
            url=self.url,
            evidence_summary=self.evidence_summary,
            remediation_steps=self.remediation_steps,
            counterevidence=self.counterevidence,
            redacted=self.redacted,
            engine=self.engine,
            fingerprint=fp,
        )

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True, slots=True)
class CoverageEntry:
    check_id: str
    domain: str
    target: str
    outcome: CoverageOutcome
    source: Literal["machine-observed", "adapter-reported"] = "machine-observed"
    detail: str = ""
    duration_ms: int = 0


@dataclass(frozen=True, slots=True)
class CoverageSummary:
    complete: bool
    total_checks: int
    executed_checks: int
    skipped_checks: int
    gaps: tuple[str, ...]
    entries: tuple[CoverageEntry, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "complete": self.complete,
            "totalChecks": self.total_checks,
            "executedChecks": self.executed_checks,
            "skippedChecks": self.skipped_checks,
            "gaps": list(self.gaps),
            "entries": [asdict(entry) for entry in self.entries],
        }


@dataclass(frozen=True, slots=True)
class ReverificationResult:
    finding_fingerprint: str
    rule_id: str | None
    reverify_scan_id: str
    outcome: Literal["passed", "failed", "needs-review"]
    before_summary: str
    after_summary: str
    verified_at: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True, slots=True)
class ScanExecutionResult:
    scan_id: str
    engine: str
    status: Literal["completed", "failed"]
    findings: tuple[RawFinding, ...]
    coverage: CoverageSummary
    requests_sent: int
    duration_ms: int
    started_at: str
    finished_at: str
    reverification: ReverificationResult | None = None
    error: str | None = None

    def severity_counts(self) -> dict[str, int]:
        counts = {"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0}
        for finding in self.findings:
            counts[finding.severity] = counts.get(finding.severity, 0) + 1
        return counts

    def to_dict(self) -> dict[str, Any]:
        return {
            "scanId": self.scan_id,
            "engine": self.engine,
            "status": self.status,
            "findings": [f.to_dict() for f in self.findings],
            "severityCounts": self.severity_counts(),
            "coverage": self.coverage.to_dict(),
            "requestsSent": self.requests_sent,
            "durationMs": self.duration_ms,
            "startedAt": self.started_at,
            "finishedAt": self.finished_at,
            "reverification": self.reverification.to_dict() if self.reverification else None,
            "error": self.error,
        }
