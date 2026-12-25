"""VulnRevealer Worker implementation adhering to shared.base.Worker."""

from __future__ import annotations

import tempfile
from pathlib import Path
from typing import Any

from shared.base import JobEnvelope, JobOutcome, Worker
from workers.reports.arabic_renderer import write_report_bundle

from .models import ScanAuthorization, ScanRequest, ScanTarget
from .sandbox import DockerSandboxBackend, RestrictedSubprocessBackend, SandboxBackend


class VulnRevealerWorker(Worker):
    """Handles `scan.security` and `scan.reverify` jobs inside an isolated sandbox."""

    name = "vulnrevealer"
    handles = ("scan.security", "scan.reverify")

    def __init__(
        self,
        *,
        workers_root: Path | None = None,
        output_root: Path | None = None,
        sandbox_image: str = "asap/vulnrevealer-sandbox:1.0.0",
    ) -> None:
        self._workers_root = workers_root or Path(__file__).resolve().parents[3]
        self._output_root = output_root
        self._sandbox_image = sandbox_image

    def select_backend(self, isolation_mode: str) -> SandboxBackend:
        if isolation_mode == "docker-sandbox":
            return DockerSandboxBackend(image=self._sandbox_image)
        return RestrictedSubprocessBackend(workers_root=self._workers_root)

    async def execute(self, job: JobEnvelope) -> JobOutcome:
        payload: dict[str, Any] = dict(job.payload)
        auth_raw = payload.get("authorization") or {}
        auth = ScanAuthorization(
            authorized_by=str(auth_raw.get("authorizedBy") or auth_raw.get("authorized_by") or ""),
            scope_statement=str(auth_raw.get("scopeStatement") or auth_raw.get("scope_statement") or ""),
            allowed_hosts=tuple(auth_raw.get("allowedHosts") or auth_raw.get("allowed_hosts") or ()),
            allowed_paths=tuple(auth_raw.get("allowedPaths") or auth_raw.get("allowed_paths") or ()),
            confirmed_at=str(auth_raw.get("confirmedAt") or auth_raw.get("confirmed_at") or ""),
            reference_ticket=auth_raw.get("referenceTicket") or auth_raw.get("reference_ticket"),
        )
        targets = tuple(
            ScanTarget(
                label=str(t.get("label", "")),
                type=str(t.get("type", "")),
                identifier=str(t.get("identifier", "")),
            )
            for t in (payload.get("targets") or [])
        )
        isolation_mode = str(payload.get("isolationMode") or payload.get("isolation_mode") or "restricted-subprocess")
        language = str(payload.get("reportLanguage") or payload.get("report_language") or "ar")
        mode = "reverify" if job.job_type == "scan.reverify" else str(
            payload.get("executionMode") or payload.get("execution_mode") or "hybrid-safe"
        )

        include_non_production = bool(
            payload.get("includeNonProduction")
            or payload.get("include_non_production")
            or payload.get("includeTestsAndMocks")
            or payload.get("include_tests_and_mocks")
            or False
        )

        request = ScanRequest(
            scan_id=str(payload.get("scanId") or job.job_id),
            tenant_id=job.tenant_id,
            name=str(payload.get("name") or f"VulnRevealer {job.job_id}"),
            targets=targets,
            authorization=auth,
            engine=str(payload.get("engine") or "vulnrevealer-deterministic"),
            execution_mode=mode,  # type: ignore[arg-type]
            isolation_mode=isolation_mode,  # type: ignore[arg-type]
            report_language="en" if language.lower() == "en" else "ar",
            domains=tuple(payload.get("domains") or ("web", "api", "secrets", "configuration", "dependency")),
            timeout_seconds=int(payload.get("timeoutSeconds") or 120),
            baseline_scan_id=payload.get("baselineScanId"),
            target_finding_fingerprint=payload.get("targetFindingFingerprint"),
            target_rule_id=payload.get("targetRuleId"),
            include_non_production=include_non_production,
        )

        backend = self.select_backend(request.isolation_mode)
        result_dict = backend.run_isolated(request)

        out_dir = (
            (self._output_root / request.scan_id)
            if self._output_root is not None
            else Path(tempfile.mkdtemp(prefix=f"vulnrevealer-{request.scan_id}-"))
        )
        artifacts = write_report_bundle(
            out_dir,
            result_dict,
            language=request.report_language,
            title=request.name,
        )

        succeeded = result_dict.get("status") == "completed"
        return JobOutcome(
            job_id=job.job_id,
            succeeded=succeeded,
            message=result_dict.get("error") or f"Completed with {len(result_dict.get('findings') or [])} finding(s).",
            artifacts=artifacts,
        )
