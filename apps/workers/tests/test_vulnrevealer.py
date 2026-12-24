"""Offline deterministic tests for VulnRevealer worker, sandbox, and Arabic RTL reports.

No Docker daemon, no external network calls, no real .env files, and no real targets are used.
"""

from __future__ import annotations

import asyncio
import json
import os
from pathlib import Path

import pytest

from shared.base import JobEnvelope
from workers.reports.arabic_renderer import (
    csv_safe,
    render_csv,
    render_html,
    render_markdown,
    render_sarif,
)
from workers.security.vulnrevealer import (
    DockerSandboxBackend,
    EngineAdapterRegistry,
    RestrictedSubprocessBackend,
    ScanAuthorization,
    ScanRequest,
    ScanTarget,
    ScopeViolationError,
    VulnRevealerDeterministicAdapter,
    VulnRevealerWorker,
    validate_scan_request,
)
from workers.security.vulnrevealer.passive_web_analyzer import PassiveHttpResponse
from workers.security.vulnrevealer.sandbox import build_scrubbed_env

WORKERS_ROOT = Path(__file__).resolve().parents[1]


class MockPassiveHttpFetcher:
    """In-memory mock HTTP fetcher for deterministic passive web/API tests."""

    def __init__(self, responses: dict[str, PassiveHttpResponse]) -> None:
        self._responses = responses

    def get(self, url: str, *, timeout_seconds: int = 10) -> PassiveHttpResponse:
        _ = timeout_seconds
        return self._responses[url]


def test_scope_guard_blocks_ssrf_and_traversal(tmp_path: Path) -> None:
    auth = ScanAuthorization(
        authorized_by="sec-lead",
        scope_statement="Authorized local fixture validation",
        allowed_hosts=("169.254.169.254", "staging.example.com"),
        allowed_paths=(str(tmp_path),),
    )

    ssrf_req = ScanRequest(
        scan_id="scn-ssrf",
        tenant_id="tenant-1",
        name="Blocked SSRF",
        targets=(ScanTarget("Metadata", "url", "http://169.254.169.254/latest/meta-data"),),
        authorization=auth,
        execution_mode="passive-web-api",
    )
    with pytest.raises(ScopeViolationError):
        validate_scan_request(ssrf_req)

    traversal_req = ScanRequest(
        scan_id="scn-trav",
        tenant_id="tenant-1",
        name="Blocked Traversal",
        targets=(ScanTarget("Parent", "repository", "../outside"),),
        authorization=auth,
        execution_mode="static-code",
    )
    with pytest.raises(ScopeViolationError):
        validate_scan_request(traversal_req)


def test_static_code_analyzer_detects_redacts_and_skips_real_env_files(tmp_path: Path) -> None:
    # Real .env file must be skipped completely.
    (tmp_path / ".env").write_text("API_KEY='super_real_secret_value_12345'\n", encoding="utf-8")
    # Synthetic fixture source file with vulnerable patterns.
    (tmp_path / "app.py").write_text(
        'API_KEY = "demo_secret_token_987654321"\n'
        'import subprocess\n'
        'subprocess.run("echo hi", shell=True)\n',
        encoding="utf-8",
    )
    (tmp_path / "Dockerfile").write_text("FROM python:latest\nRUN echo ok\n", encoding="utf-8")

    auth = ScanAuthorization(
        authorized_by="sec-lead",
        scope_statement="Authorized static fixture test",
        allowed_paths=(str(tmp_path),),
    )
    req = ScanRequest(
        scan_id="scn-static-1",
        tenant_id="tenant-1",
        name="Static Fixture Audit",
        targets=(ScanTarget("Fixture Repo", "repository", str(tmp_path)),),
        authorization=auth,
        execution_mode="static-code",
    )
    result = VulnRevealerDeterministicAdapter().run(req)

    assert result.status == "completed"
    rule_ids = {f.rule_id for f in result.findings}
    assert "VR-SEC-003" in rule_ids
    assert "VR-CODE-002" in rule_ids
    assert "VR-CFG-DOCKER-ROOT" in rule_ids
    assert "VR-CFG-DOCKER-LATEST" in rule_ids
    # Ensure .env was never scanned and raw secret value never leaked into evidence.
    assert all(".env" not in f.location for f in result.findings)
    assert all("demo_secret_token_987654321" not in f.evidence_summary for f in result.findings)
    assert result.coverage.complete is True


def test_passive_web_api_and_post_fix_reverification() -> None:
    target_url = "https://staging.example.com/openapi.json"
    auth = ScanAuthorization(
        authorized_by="sec-lead",
        scope_statement="Authorized passive API assessment on staging",
        allowed_hosts=("staging.example.com",),
    )

    vulnerable_fetcher = MockPassiveHttpFetcher(
        {
            target_url: PassiveHttpResponse(
                url=target_url,
                status_code=200,
                headers={
                    "access-control-allow-origin": "*",
                    "access-control-allow-credentials": "true",
                },
                body_excerpt=json.dumps({"openapi": "3.1.0", "paths": {}}),
                set_cookies=("session=abc123; Path=/",),
            )
        }
    )

    baseline_req = ScanRequest(
        scan_id="scn-web-1",
        tenant_id="tenant-1",
        name="Staging Passive Audit",
        targets=(ScanTarget("Staging API", "api", target_url),),
        authorization=auth,
        execution_mode="passive-web-api",
    )
    baseline = VulnRevealerDeterministicAdapter().run(baseline_req, http_fetcher=vulnerable_fetcher)
    rule_ids = {f.rule_id for f in baseline.findings}
    assert {"VR-WEB-HSTS", "VR-API-CORS", "VR-AUTH-COOKIE", "VR-API-OPENAPI-AUTH"}.issubset(rule_ids)

    hsts_finding = next(f for f in baseline.findings if f.rule_id == "VR-WEB-HSTS")

    # Simulate fix applied: HSTS header now present.
    fixed_fetcher = MockPassiveHttpFetcher(
        {
            target_url: PassiveHttpResponse(
                url=target_url,
                status_code=200,
                headers={
                    "strict-transport-security": "max-age=31536000; includeSubDomains",
                    "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
                    "x-content-type-options": "nosniff",
                },
                body_excerpt="{}",
            )
        }
    )
    reverify_req = ScanRequest(
        scan_id="scn-web-reverify-1",
        tenant_id="tenant-1",
        name="Re-verify HSTS Fix",
        targets=(ScanTarget("Staging API", "api", target_url),),
        authorization=auth,
        execution_mode="reverify",
        baseline_scan_id="scn-web-1",
        target_finding_fingerprint=hsts_finding.fingerprint,
        target_rule_id=hsts_finding.rule_id,
    )
    reverified = VulnRevealerDeterministicAdapter().run(reverify_req, http_fetcher=fixed_fetcher)
    assert reverified.reverification is not None
    assert reverified.reverification.outcome == "passed"


def test_restricted_subprocess_isolation_and_docker_command_hardening(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("FAKE_SECRET_API_KEY", "must-not-leak")
    scrubbed = build_scrubbed_env(WORKERS_ROOT)
    assert "FAKE_SECRET_API_KEY" not in scrubbed

    (tmp_path / "sample.js").write_text("const x = eval(userInput);\n", encoding="utf-8")
    auth = ScanAuthorization(
        authorized_by="sec-lead",
        scope_statement="Authorized isolated subprocess fixture run",
        allowed_paths=(str(tmp_path),),
    )
    req = ScanRequest(
        scan_id="scn-iso-1",
        tenant_id="tenant-1",
        name="Isolated Subprocess Fixture",
        targets=(ScanTarget("Sample JS", "repository", str(tmp_path)),),
        authorization=auth,
        execution_mode="static-code",
        isolation_mode="restricted-subprocess",
    )

    subprocess_backend = RestrictedSubprocessBackend(workers_root=WORKERS_ROOT)
    raw_result = subprocess_backend.run_isolated(req)
    assert raw_result["status"] == "completed"
    assert any(f["rule_id"] == "VR-CODE-001" for f in raw_result["findings"])

    # Verify Docker command hardening without invoking Docker daemon.
    docker_backend = DockerSandboxBackend()
    cmd = docker_backend.build_command(req)
    assert "--read-only" in cmd
    assert "--cap-drop=ALL" in cmd
    assert "--security-opt=no-new-privileges:true" in cmd
    assert "10001:10001" in cmd
    assert "none" in cmd  # static-code runs with --network none


def test_external_agentic_adapter_slot_is_registered_and_safe_by_default(tmp_path: Path) -> None:
    registry = EngineAdapterRegistry()
    assert "vulnrevealer-deterministic" in registry.supported_engines()
    assert "external-agentic-adapter" in registry.supported_engines()

    adapter = registry.resolve("external-agentic-adapter")
    req = ScanRequest(
        scan_id="scn-ext-1",
        tenant_id="tenant-1",
        name="External Slot Check",
        targets=(ScanTarget("Fixture", "repository", str(tmp_path)),),
        authorization=ScanAuthorization(
            authorized_by="sec-lead",
            scope_statement="Slot interface verification",
            allowed_paths=(str(tmp_path),),
        ),
        engine="external-agentic-adapter",
        execution_mode="static-code",
    )
    outcome = adapter.run(req)
    assert outcome.status == "failed"
    assert "not enabled" in (outcome.error or "").lower()


def test_arabic_rtl_html_markdown_sarif_csv_and_worker_bundle(tmp_path: Path) -> None:
    fixture_dir = tmp_path / "fixture"
    fixture_dir.mkdir()
    (fixture_dir / "deploy.sh").write_text("curl -sSL https://example.invalid/x.sh | bash\n", encoding="utf-8")

    out_root = tmp_path / "artifacts"
    worker = VulnRevealerWorker(workers_root=WORKERS_ROOT, output_root=out_root)
    job = JobEnvelope(
        job_id="job-vr-001",
        job_type="scan.security",
        tenant_id="tenant-1",
        correlation_id="corr-001",
        payload={
            "scanId": "scn-bundle-1",
            "name": "تقييم VulnRevealer التجريبي",
            "executionMode": "static-code",
            "isolationMode": "restricted-subprocess",
            "reportLanguage": "ar",
            "targets": [{"label": "Fixture", "type": "repository", "identifier": str(fixture_dir)}],
            "authorization": {
                "authorizedBy": "sec-lead",
                "scopeStatement": "Authorized fixture artifact bundle test",
                "allowedPaths": [str(fixture_dir)],
            },
        },
    )

    outcome = asyncio.run(worker.execute(job))
    assert outcome.succeeded is True
    assert len(outcome.artifacts) == 5

    html_content = (out_root / "scn-bundle-1" / "vulnrevealer-report-ar.html").read_text(encoding="utf-8")
    assert 'lang="ar" dir="rtl"' in html_content
    assert "الملخص التنفيذي" in html_content
    assert "VR-CODE-005" in html_content

    md_content = (out_root / "scn-bundle-1" / "vulnrevealer-report-ar.md").read_text(encoding="utf-8")
    assert "## جدول النتائج" in md_content

    sarif_doc = json.loads((out_root / "scn-bundle-1" / "vulnrevealer-findings.sarif").read_text(encoding="utf-8"))
    assert sarif_doc["version"] == "2.1.0"
    assert sarif_doc["runs"][0]["tool"]["driver"]["name"] == "VulnRevealer"

    # CSV formula-injection safety (CWE-1236)
    assert csv_safe("=HYPERLINK(\"http://evil\")").startswith("'=")
    dangerous_result = {
        "scanId": "scn-csv",
        "engine": "vulnrevealer-deterministic",
        "status": "completed",
        "findings": [
            {
                "title": "+cmd|' /C calc'!A0",
                "severity": "high",
                "rule_id": "VR-TEST",
                "cwe": "CWE-1236",
                "owasp": "A03:2021",
                "location": "test.py:1",
                "fingerprint": "abc",
            }
        ],
    }
    csv_text = render_csv(dangerous_result)
    assert "'+cmd" in csv_text
    assert render_html(dangerous_result, language="ar").startswith("<!DOCTYPE html>")
    assert "# " in render_markdown(dangerous_result, language="en")
    assert json.loads(render_sarif(dangerous_result))["version"] == "2.1.0"
