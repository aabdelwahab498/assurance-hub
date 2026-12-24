"""100% local deterministic static code, secret, configuration, and dependency analyzers.

Zero LLM calls and zero external network egress. All matched secret snippets are redacted
before leaving the analyzer.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from .models import CoverageEntry, RawFinding

_SKIP_DIRS = frozenset(
    {
        ".git",
        "node_modules",
        "__pycache__",
        ".venv",
        "venv",
        "dist",
        "build",
        "bin",
        "obj",
        ".next",
    }
)
_CODE_EXTENSIONS = frozenset(
    {".py", ".js", ".jsx", ".ts", ".tsx", ".cs", ".go", ".java", ".rb", ".php", ".sh"}
)
_CONFIG_FILENAMES = frozenset(
    {
        "dockerfile",
        "docker-compose.yml",
        "docker-compose.yaml",
        "package.json",
        "pyproject.toml",
        "requirements.txt",
    }
)
_MAX_FILE_BYTES = 512 * 1024

_SECRET_RULES: tuple[tuple[str, str, re.Pattern[str], str, str, float], ...] = (
    (
        "VR-SEC-001",
        "Hardcoded AWS Access Key ID",
        re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
        "CWE-798",
        "A02:2021",
        9.0,
    ),
    (
        "VR-SEC-002",
        "Embedded Private Key Block",
        re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----"),
        "CWE-321",
        "A02:2021",
        9.4,
    ),
    (
        "VR-SEC-003",
        "Hardcoded API Secret or Password Assignment",
        re.compile(
            r"""(?i)\b(?:api_key|secret_key|jwt_secret|db_password|password)\b\s*[:=]\s*["']([^"'\s]{10,})["']"""
        ),
        "CWE-798",
        "A07:2021",
        8.2,
    ),
)

_CODE_PATTERN_RULES: tuple[tuple[str, str, str, re.Pattern[str], str, str, str, float, str], ...] = (
    (
        "VR-CODE-001",
        "Dynamic Code Execution via eval/exec",
        "high",
        re.compile(r"\b(?:eval|exec)\s*\("),
        "CWE-94",
        "A03:2021",
        "web",
        8.1,
        "Replace dynamic evaluation with strict allowlisted parsers or explicit dispatch maps.",
    ),
    (
        "VR-CODE-002",
        "Shell Injection Risk (subprocess shell=True)",
        "high",
        re.compile(r"subprocess\.(?:run|Popen|call|check_output)\([^)]*shell\s*=\s*True"),
        "CWE-78",
        "A03:2021",
        "web",
        8.6,
        "Pass command arguments as a list with shell=False and validate user inputs.",
    ),
    (
        "VR-CODE-003",
        "Unsafe HTML Injection Sink (dangerouslySetInnerHTML / innerHTML)",
        "medium",
        re.compile(r"\bdangerouslySetInnerHTML\b|\.innerHTML\s*="),
        "CWE-79",
        "A03:2021",
        "web",
        6.5,
        "Render text via framework escaping or sanitize HTML with a strict allowlist before injection.",
    ),
    (
        "VR-CODE-004",
        "Potential SQL Query Concatenation",
        "high",
        re.compile(r"""(?i)\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(?:\+\s*[a-zA-Z_]|f["']|\$\{)"""),
        "CWE-89",
        "A03:2021",
        "api",
        8.8,
        "Use parameterized queries or prepared statements instead of string interpolation.",
    ),
    (
        "VR-CODE-005",
        "Unsafe Remote Script Pipe (curl | bash)",
        "high",
        re.compile(r"curl\s+[^|\n]*\|\s*(?:ba)?sh\b"),
        "CWE-494",
        "A08:2021",
        "configuration",
        8.0,
        "Install pinned, checksum-verified artifacts instead of piping remote scripts directly to a shell.",
    ),
)


def _redact_line(line: str) -> str:
    masked = re.sub(r"([\"'])([^\"']{6,})(\1)", r"\1***REDACTED***\3", line.strip())
    masked = re.sub(r"\bAKIA[0-9A-Z]{16}\b", "AKIA***REDACTED***", masked)
    return masked[:180]


def _iter_scannable_files(root: Path) -> list[Path]:
    if root.is_file():
        return [root]
    files: list[Path] = []
    if not root.exists():
        return files
    for path in sorted(root.rglob("*")):
        if any(part in _SKIP_DIRS for part in path.parts):
            continue
        if not path.is_file():
            continue
        # Never read real .env files (user policy).
        if path.name == ".env" or path.name.startswith(".env."):
            continue
        if path.stat().st_size > _MAX_FILE_BYTES:
            continue
        lower_name = path.name.lower()
        if path.suffix.lower() in _CODE_EXTENSIONS or lower_name in _CONFIG_FILENAMES or lower_name.endswith(".dockerfile"):
            files.append(path)
    return files


def scan_local_code(
    root: Path,
    *,
    only_rule_id: str | None = None,
) -> tuple[list[RawFinding], list[CoverageEntry]]:
    """Run deterministic local code, secret, and configuration checks against a path."""
    findings: list[RawFinding] = []
    coverage: list[CoverageEntry] = []
    files = _iter_scannable_files(root)

    if not files:
        coverage.append(
            CoverageEntry(
                check_id="static.code.discovery",
                domain="configuration",
                target=str(root),
                outcome="not-applicable",
                detail="No eligible source or configuration files discovered in target path.",
            )
        )
        return findings, coverage

    secret_hits = 0
    code_hits = 0
    config_hits = 0
    dep_hits = 0

    for file_path in files:
        try:
            content = file_path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue

        rel = file_path.relative_to(root).as_posix() if root.is_dir() else file_path.name
        lines = content.splitlines()
        lower_name = file_path.name.lower()

        # 1. Secret rules
        for rule_id, title, pattern, cwe, owasp, cvss in _SECRET_RULES:
            if only_rule_id and rule_id != only_rule_id:
                continue
            for idx, line in enumerate(lines, start=1):
                if pattern.search(line):
                    secret_hits += 1
                    findings.append(
                        RawFinding(
                            rule_id=rule_id,
                            title=title,
                            description=f"Detected potential hardcoded secret matching {rule_id} in {rel}:{idx}.",
                            domain="secrets",
                            category="Secrets Exposure",
                            severity="critical" if cvss >= 9.0 else "high",
                            location=f"{rel}:{idx}",
                            cwe=cwe,
                            owasp=owasp,
                            cvss_score=cvss,
                            confidence="high",
                            file_path=rel,
                            line_number=idx,
                            evidence_summary=_redact_line(line),
                            remediation_steps="Rotate the exposed credential immediately and load it from an approved secret manager.",
                            redacted=True,
                        ).with_fingerprint()
                    )

        # 2. Code pattern rules
        for rule_id, title, severity, pattern, cwe, owasp, domain, cvss, remediation in _CODE_PATTERN_RULES:
            if only_rule_id and rule_id != only_rule_id:
                continue
            for idx, line in enumerate(lines, start=1):
                if pattern.search(line):
                    code_hits += 1
                    findings.append(
                        RawFinding(
                            rule_id=rule_id,
                            title=title,
                            description=f"Static deterministic rule {rule_id} matched in {rel}:{idx}.",
                            domain=domain,
                            category="Insecure Code Pattern",
                            severity=severity,  # type: ignore[arg-type]
                            location=f"{rel}:{idx}",
                            cwe=cwe,
                            owasp=owasp,
                            cvss_score=cvss,
                            confidence="medium",
                            file_path=rel,
                            line_number=idx,
                            evidence_summary=_redact_line(line),
                            remediation_steps=remediation,
                            redacted=True,
                        ).with_fingerprint()
                    )

        # 3. Container / Dockerfile hygiene
        if lower_name == "dockerfile" or lower_name.endswith(".dockerfile"):
            if (not only_rule_id or only_rule_id == "VR-CFG-DOCKER-ROOT") and not re.search(
                r"(?m)^\s*USER\s+(?!root\b)\S+", content
            ):
                config_hits += 1
                findings.append(
                    RawFinding(
                        rule_id="VR-CFG-DOCKER-ROOT",
                        title="Container Runs Without Explicit Non-Root USER",
                        description=f"{rel} does not declare a non-root USER directive.",
                        domain="container",
                        category="Container Hardening",
                        severity="medium",
                        location=f"{rel}:1",
                        cwe="CWE-250",
                        owasp="A05:2021",
                        cvss_score=5.8,
                        confidence="high",
                        file_path=rel,
                        line_number=1,
                        evidence_summary="Missing non-root USER instruction in Dockerfile.",
                        remediation_steps="Create a dedicated low-privilege user and add a `USER <non-root>` instruction.",
                    ).with_fingerprint()
                )

            if (not only_rule_id or only_rule_id == "VR-CFG-DOCKER-LATEST") and re.search(
                r"(?m)^\s*FROM\s+\S+:latest\b", content
            ):
                config_hits += 1
                findings.append(
                    RawFinding(
                        rule_id="VR-CFG-DOCKER-LATEST",
                        title="Unpinned Base Image Tag (:latest)",
                        description=f"{rel} references a mutable ':latest' base image tag.",
                        domain="container",
                        category="Supply Chain Integrity",
                        severity="low",
                        location=f"{rel}:1",
                        cwe="CWE-1104",
                        owasp="A08:2021",
                        cvss_score=3.7,
                        confidence="high",
                        file_path=rel,
                        line_number=1,
                        evidence_summary="FROM image uses mutable :latest tag.",
                        remediation_steps="Pin base images to a specific version tag or immutable SHA-256 digest.",
                    ).with_fingerprint()
                )

        # 4. Dependency manifest hygiene (package.json wildcards)
        if lower_name == "package.json" and (not only_rule_id or only_rule_id == "VR-DEP-UNPINNED"):
            try:
                pkg = json.loads(content)
            except json.JSONDecodeError:
                pkg = {}
            for section in ("dependencies", "devDependencies"):
                deps = pkg.get(section)
                if isinstance(deps, dict):
                    for dep_name, version_spec in deps.items():
                        if isinstance(version_spec, str) and version_spec.strip() in {"*", "latest"}:
                            dep_hits += 1
                            findings.append(
                                RawFinding(
                                    rule_id="VR-DEP-UNPINNED",
                                    title=f"Unpinned Dependency Version ({dep_name})",
                                    description=f"Package '{dep_name}' in {rel} uses an unpinned spec '{version_spec}'.",
                                    domain="dependency",
                                    category="Dependency Pinning",
                                    severity="medium",
                                    location=f"{rel}:{dep_name}",
                                    cwe="CWE-1104",
                                    owasp="A06:2021",
                                    cvss_score=5.0,
                                    confidence="high",
                                    file_path=rel,
                                    line_number=1,
                                    evidence_summary=f"{dep_name}: {version_spec}",
                                    remediation_steps="Pin the dependency to an explicit tested version range and commit the lockfile.",
                                ).with_fingerprint()
                            )

    coverage.extend(
        [
            CoverageEntry(
                check_id="static.secrets",
                domain="secrets",
                target=str(root),
                outcome="finding-reported" if secret_hits else "no-issue-found",
                detail=f"Scanned {len(files)} file(s); {secret_hits} finding(s).",
            ),
            CoverageEntry(
                check_id="static.code_patterns",
                domain="web",
                target=str(root),
                outcome="finding-reported" if code_hits else "no-issue-found",
                detail=f"Scanned {len(files)} file(s); {code_hits} finding(s).",
            ),
            CoverageEntry(
                check_id="static.container_config",
                domain="container",
                target=str(root),
                outcome="finding-reported" if config_hits else "no-issue-found",
                detail=f"Checked container/config hygiene; {config_hits} finding(s).",
            ),
            CoverageEntry(
                check_id="static.dependency_manifests",
                domain="dependency",
                target=str(root),
                outcome="finding-reported" if dep_hits else "no-issue-found",
                detail=f"Checked dependency manifests; {dep_hits} finding(s).",
            ),
        ]
    )

    return findings, coverage
