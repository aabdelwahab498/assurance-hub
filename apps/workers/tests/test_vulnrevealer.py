"""Offline deterministic tests for VulnRevealer worker, sandbox, and Arabic RTL reports.

No Docker daemon, no external network calls, no real .env files, and no real targets are used.
"""

from __future__ import annotations

import asyncio
import json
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


def test_sql_concatenation_rule_precision_avoids_react_false_positives(tmp_path: Path) -> None:
    (tmp_path / "ui.tsx").write_text(
        "export const Actions = ({ item }: { item: { id: string; name: string } }) => (\n"
        "  <div>\n"
        "    <button aria-label={`Delete ${item.name}`}>Delete</button>\n"
        "    <button aria-label={`Select ${item.name}`}>Select</button>\n"
        "    <p>{`This will permanently delete ${item.name}`}</p>\n"
        "  </div>\n"
        ");\n"
        "export const client = {\n"
        "  update: (id: string) => fetch(`/release/assessments/${id}`),\n"
        "};\n"
        'export const safeSql = db.execute("SELECT * FROM orders WHERE ref = @ref", { ref: val });\n',
        encoding="utf-8",
    )
    (tmp_path / "queries.ts").write_text(
        "export function q1(uid: string) {\n"
        "  return db.query(`SELECT * FROM users WHERE id = ${uid}`);\n"
        "}\n"
        'export function q2(tbl: string) { return db.query("DELETE FROM " + tbl); }\n',
        encoding="utf-8",
    )
    (tmp_path / "queries.py").write_text(
        'q3 = f"INSERT INTO audit_log (actor) VALUES (\'{actor}\')"\n'
        'q4 = "UPDATE accounts SET role = \'" + role + "\' WHERE id = " + uid\n',
        encoding="utf-8",
    )
    (tmp_path / "Repo.cs").write_text(
        'var sql = $"SELECT * FROM Orders WHERE Id = {orderId}";\n',
        encoding="utf-8",
    )

    req = ScanRequest(
        scan_id="scn-sql-precision",
        tenant_id="tenant-1",
        name="SQL Precision Test",
        targets=(ScanTarget("SQL Fixture", "repository", str(tmp_path)),),
        authorization=ScanAuthorization(
            authorized_by="sec-lead",
            scope_statement="Authorized SQL precision test fixture",
            allowed_paths=(str(tmp_path),),
        ),
        execution_mode="static-code",
    )
    result = VulnRevealerDeterministicAdapter().run(req)
    sql_findings = [f for f in result.findings if f.rule_id == "VR-CODE-004"]
    locations = {f.location for f in sql_findings}

    assert all("ui.tsx" not in loc for loc in locations)
    assert "queries.ts:2" in locations
    assert "queries.ts:4" in locations
    assert "queries.py:1" in locations
    assert "queries.py:2" in locations
    assert "Repo.cs:1" in locations


def test_non_production_exclusion_is_optional_and_toggleable(tmp_path: Path) -> None:
    (tmp_path / "src").mkdir()
    (tmp_path / "src" / "clean.py").write_text("x = 1\n", encoding="utf-8")

    (tmp_path / "tests").mkdir()
    (tmp_path / "tests" / "test_demo.py").write_text("eval(user_input)\n", encoding="utf-8")

    (tmp_path / "src" / "services").mkdir()
    (tmp_path / "src" / "services" / "dataset.ts").write_text(
        "export const x = { dangerouslySetInnerHTML: { __html: 'a' } };\n",
        encoding="utf-8",
    )

    rule_dir = tmp_path / "workers" / "security" / "vulnrevealer"
    rule_dir.mkdir(parents=True)
    (rule_dir / "static_analyzer.py").write_text(
        'RULE = "curl https://example.invalid/a.sh | bash"\n',
        encoding="utf-8",
    )

    auth = ScanAuthorization(
        authorized_by="sec-lead",
        scope_statement="Authorized non-production filter toggle test",
        allowed_paths=(str(tmp_path),),
    )
    backend = RestrictedSubprocessBackend(workers_root=WORKERS_ROOT)

    default_req = ScanRequest(
        scan_id="scn-prod-only",
        tenant_id="tenant-1",
        name="Production Only",
        targets=(ScanTarget("Repo", "repository", str(tmp_path)),),
        authorization=auth,
        execution_mode="static-code",
    )
    prod_only = backend.run_isolated(default_req)
    assert prod_only["status"] == "completed"
    assert prod_only["findings"] == []

    opt_in_req = ScanRequest(
        scan_id="scn-include-all",
        tenant_id="tenant-1",
        name="Include Non Production",
        targets=(ScanTarget("Repo", "repository", str(tmp_path)),),
        authorization=auth,
        execution_mode="static-code",
        include_non_production=True,
    )
    included = backend.run_isolated(opt_in_req)
    assert included["status"] == "completed"
    found_files = {f["file_path"] for f in included["findings"]}
    assert "tests/test_demo.py" in found_files
    assert "src/services/dataset.ts" in found_files
    assert "workers/security/vulnrevealer/static_analyzer.py" in found_files


def test_appsettings_json_config_rules_enforce_full_value_redaction(tmp_path: Path) -> None:
    secret_a = "fake-identity-signing-key-must-never-appear"
    secret_b = "fake-jwt-signing-key-must-never-appear"
    secret_db = "fake-db-password-never-appear"

    (tmp_path / "appsettings.json").write_text(
        json.dumps(
            {
                "AllowedHosts": "*",
                "Asap": {
                    "Identity": {"SigningKey": ""},
                    "Authentication": {"Jwt": {"RequireHttpsMetadata": False}},
                },
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (tmp_path / "appsettings.Development.json").write_text(
        json.dumps(
            {
                "Asap": {
                    "Database": {
                        "EnableSensitiveDataLogging": True,
                        "ConnectionString": f"Host=localhost;Password={secret_db}",
                    },
                    "Identity": {"SigningKey": secret_a},
                    "Authentication": {"Jwt": {"SigningKey": secret_b}},
                }
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    req = ScanRequest(
        scan_id="scn-appsettings",
        tenant_id="tenant-1",
        name="Appsettings Config Audit",
        targets=(ScanTarget("Config", "repository", str(tmp_path)),),
        authorization=ScanAuthorization(
            authorized_by="sec-lead",
            scope_statement="Authorized appsettings configuration audit test",
            allowed_paths=(str(tmp_path),),
        ),
        execution_mode="static-code",
    )
    result = VulnRevealerDeterministicAdapter().run(req)
    rule_ids = {f.rule_id for f in result.findings}

    assert "VR-CFG-ASPNET-ALLOWED-HOSTS" in rule_ids
    assert "VR-CFG-ASPNET-HTTPS-DISABLED" in rule_ids
    assert "VR-CFG-ASPNET-SENSITIVE-LOGGING" in rule_ids
    assert "VR-CFG-ASPNET-SECRET" in rule_ids

    # Empty SigningKey in appsettings.json must NOT be flagged.
    secret_findings = [f for f in result.findings if f.rule_id == "VR-CFG-ASPNET-SECRET"]
    assert len(secret_findings) == 3
    assert all(f.file_path == "appsettings.Development.json" for f in secret_findings)
    # Distinct line numbers resolved per key.
    assert len({f.line_number for f in secret_findings}) == 3

    # Full value redaction across JSON, HTML, Markdown, SARIF, and CSV.
    result_dict = result.to_dict()
    rendered_all = "\n".join(
        [
            json.dumps(result_dict, ensure_ascii=False),
            render_html(result_dict, language="ar"),
            render_markdown(result_dict, language="ar"),
            render_sarif(result_dict),
            render_csv(result_dict),
        ]
    )
    for forbidden in (secret_a, secret_b, secret_db, "never-appear"):
        assert forbidden not in rendered_all
    assert all("***REDACTED***" in f.evidence_summary for f in result.findings)


def test_ci_workflow_yaml_security_rules(tmp_path: Path) -> None:
    wf_dir = tmp_path / ".github" / "workflows"
    wf_dir.mkdir(parents=True)

    (wf_dir / "insecure.yml").write_text(
        "name: insecure\n"
        "on:\n"
        "  pull_request_target:\n"
        "jobs:\n"
        "  build:\n"
        "    runs-on: ubuntu-latest\n"
        "    steps:\n"
        "      - uses: actions/checkout@v4\n"
        "        with:\n"
        "          ref: ${{ github.event.pull_request.head.sha }}\n"
        "      - name: Print title\n"
        '        run: echo "${{ github.event.pull_request.title }}"\n'
        "      - name: Bad installer\n"
        "        run: curl -sSL https://example.invalid/x.sh | bash\n",
        encoding="utf-8",
    )
    (wf_dir / "write-all.yml").write_text(
        "name: broad\n"
        "on: [push]\n"
        "permissions: write-all\n"
        "jobs:\n"
        "  ci:\n"
        "    runs-on: ubuntu-latest\n"
        "    steps:\n"
        "      - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11\n",
        encoding="utf-8",
    )
    (wf_dir / "hardened.yml").write_text(
        "name: hardened\n"
        "on: [push]\n"
        "permissions:\n"
        "  contents: read\n"
        "jobs:\n"
        "  ci:\n"
        "    runs-on: ubuntu-latest\n"
        "    steps:\n"
        "      - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11\n"
        "      - name: Safe matrix check\n"
        '        run: echo "${{ matrix.app }}"\n'
        "        env:\n"
        "          API_KEY: ${{ secrets.API_KEY }}\n",
        encoding="utf-8",
    )

    req = ScanRequest(
        scan_id="scn-ci-rules",
        tenant_id="tenant-1",
        name="CI Workflow Audit",
        targets=(ScanTarget("CI", "repository", str(tmp_path)),),
        authorization=ScanAuthorization(
            authorized_by="sec-lead",
            scope_statement="Authorized CI workflow rules test",
            allowed_paths=(str(tmp_path),),
        ),
        execution_mode="static-code",
    )
    result = VulnRevealerDeterministicAdapter().run(req)

    insecure_rules = {f.rule_id for f in result.findings if f.file_path == ".github/workflows/insecure.yml"}
    assert {
        "VR-CFG-CI-PERMISSIONS",
        "VR-CFG-CI-PULL-REQUEST-TARGET",
        "VR-CFG-CI-UNPINNED-ACTION",
        "VR-CFG-CI-SCRIPT-INJECTION",
        "VR-CODE-005",
    }.issubset(insecure_rules)

    write_all_rules = {
        f.rule_id for f in result.findings if f.file_path == ".github/workflows/write-all.yml"
    }
    assert write_all_rules == {"VR-CFG-CI-PERMISSIONS-WRITE-ALL"}

    hardened_findings = [
        f for f in result.findings if f.file_path == ".github/workflows/hardened.yml"
    ]
    assert hardened_findings == []
