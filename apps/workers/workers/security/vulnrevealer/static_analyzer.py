"""100% local deterministic static code, secret, configuration, and dependency analyzers.

Zero LLM calls and zero external network egress. All matched secret snippets and
appsettings configuration values are redacted before leaving the analyzer.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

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
_NON_PROD_DIRS = frozenset(
    {
        "tests",
        "test",
        "__tests__",
        "spec",
        "specs",
        "mocks",
        "__mocks__",
        "mock",
        "fixtures",
        "__fixtures__",
        "seeds",
    }
)
_MOCK_FILENAMES = frozenset(
    {
        "dataset.ts",
        "dataset.js",
        "dataset.tsx",
        "mock.ts",
        "mocks.ts",
        "mock-data.ts",
        "seed.ts",
        "fixtures.ts",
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
_CI_WORKFLOW_FILENAMES = frozenset(
    {
        ".gitlab-ci.yml",
        ".gitlab-ci.yaml",
        "azure-pipelines.yml",
        "azure-pipelines.yaml",
        "bitbucket-pipelines.yml",
        "buildspec.yml",
        "buildspec.yaml",
    }
)
_ASPNET_SECRET_KEYS = frozenset(
    {
        "signingkey",
        "secretkey",
        "secret",
        "apikey",
        "jwtsecret",
        "clientsecret",
        "privatekey",
        "password",
        "pwd",
        "accesstoken",
        "refreshtoken",
        "encryptionkey",
        "masterkey",
        "sharedaccesskey",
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
            r"""(?i)\b(?:api_key|secret_key|jwt_secret|db_password|password)\b"""
            r"""\s*[:=]\s*["']([^"'\s]{10,})["']"""
        ),
        "CWE-798",
        "A07:2021",
        8.2,
    ),
)

_CURL_PIPE_SHELL_RE = re.compile(r"curl\s+[^|\n]*\|\s*(?:ba)?sh\b")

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
        "VR-CODE-005",
        "Unsafe Remote Script Pipe (curl | bash)",
        "high",
        _CURL_PIPE_SHELL_RE,
        "CWE-494",
        "A08:2021",
        "configuration",
        8.0,
        "Install pinned, checksum-verified artifacts instead of piping remote scripts directly to a shell.",
    ),
)

# Tightened VR-CODE-004: requires actual SQL structure (FROM/INTO/SET/WHERE in a query string)
# combined with dynamic interpolation or string concatenation (not plain UI labels or @param SQL).
_SQL_QUERY_CLAUSE_RE = re.compile(
    r"""(?i)(?:["'`]\s*|(?<![a-zA-Z0-9_])(?:[fF][rR]?|[rR][fF]|\$@|@\$|\$)["']\s*)(?:"""
    r"""SELECT\s+(?:\*|DISTINCT\b|TOP\b|[a-zA-Z_][\w.,\s()*]{0,120}?)\s+FROM\b"""
    r"""|INSERT\s+INTO\b"""
    r"""|UPDATE\s+[`"\[\]a-zA-Z_][\w.`"\[\]-]*\s+SET\b"""
    r"""|DELETE\s+FROM\b"""
    r"""|WHERE\s+[`"\[\]a-zA-Z_][\w.`"\[\]-]*\s*(?:=|!=|<>|LIKE\b|IN\b)"""
    r""")"""
)
_SQL_DYNAMIC_RE = re.compile(
    r"""(?:(?<!\\)\$\{[^}]+\}"""
    r"""|(?<![a-zA-Z0-9_])(?:[fF][rR]?|[rR][fF]|\$@|@\$|\$)(?:["']{3}|["'])[^;\n]*\{[^}]+\}"""
    r"""|["'`]\s*\+\s*[a-zA-Z_$(]"""
    r"""|[a-zA-Z_$)\]]\s*\+\s*["'`]"""
    r"""|["']\s*(?:%\s*[\w(\[]|\.format\s*\())"""
)

_JSON_TOKEN_RE = re.compile(r'"(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|[{\[\]}]')
_CONN_SECRET_RE = re.compile(r"(?i)(?:password|pwd|accountkey|sharedaccesskey|secret)\s*=\s*[^;\s]+")
_PLACEHOLDER_VALUE_RE = re.compile(r"^(?:\$\{[^}]+\}|\$\([^)]+\)|#\{[^}]+\}|<[^>]+>)$")

_CI_USES_RE = re.compile(r"""^\s*-?\s*uses\s*:\s*["']?([^#\s"']+)["']?""")
_CI_SHA_PIN_RE = re.compile(r"@[0-9a-fA-F]{40}$")
_CI_PERMISSIONS_DECL_RE = re.compile(r"(?m)^\s*permissions\s*:")
_CI_PERMISSIONS_WRITE_ALL_RE = re.compile(r"^\s*permissions\s*:\s*write-all\b")
_CI_RUN_LINE_RE = re.compile(r"^(\s*)(?:-\s*)?run\s*:\s*(.*)$")
_CI_UNTRUSTED_EXPR_RE = re.compile(
    r"\$\{\{\s*github\.(?:"
    r"head_ref"
    r"|event\.(?:issue|pull_request|comment|review|discussion)\.(?:title|body)"
    r"|event\.commits\b"
    r")[^}]*\}\}"
)
_CI_PR_TARGET_RE = re.compile(r"(?m)^\s*pull_request_target\s*:")
_CI_PR_HEAD_CHECKOUT_RE = re.compile(r"ref\s*:\s*.*\$\{\{\s*github\.event\.pull_request\.head\.")
_CI_SECRET_REF_RE = re.compile(r"\$\{\{\s*(?:secrets|vars)\.")


def _redact_line(line: str) -> str:
    masked = re.sub(r"([\"'])([^\"']{6,})(\1)", r"\1***REDACTED***\3", line.strip())
    masked = re.sub(r"\bAKIA[0-9A-Z]{16}\b", "AKIA***REDACTED***", masked)
    return masked[:180]


def _redact_yaml_secret_line(line: str) -> str:
    stripped = line.strip()
    if ":" in stripped:
        key, _ = stripped.split(":", 1)
        return f"{key.strip()}: ***REDACTED***"[:180]
    if "=" in stripped:
        key, _ = stripped.split("=", 1)
        return f"{key.strip()}=***REDACTED***"[:180]
    return "***REDACTED***"


def _matches_sql_concatenation(line: str) -> bool:
    return bool(_SQL_QUERY_CLAUSE_RE.search(line) and _SQL_DYNAMIC_RE.search(line))


def _is_appsettings_file(path: Path) -> bool:
    lower = path.name.lower()
    return lower == "appsettings.json" or (
        lower.startswith("appsettings.") and lower.endswith(".json")
    )


def _is_github_workflow(rel: Path) -> bool:
    parts = [p.lower() for p in rel.parts]
    for idx in range(len(parts) - 2):
        if parts[idx] == ".github" and parts[idx + 1] == "workflows":
            return rel.suffix.lower() in {".yml", ".yaml"}
    return False


def _is_ci_workflow_file(path: Path, root: Path) -> bool:
    if path.suffix.lower() not in {".yml", ".yaml"}:
        return False
    lower = path.name.lower()
    if lower in _CI_WORKFLOW_FILENAMES:
        return True
    rel = path.relative_to(root) if root.is_dir() else Path(path.name)
    if _is_github_workflow(rel):
        return True
    parts = [p.lower() for p in rel.parts]
    return len(parts) >= 2 and parts[-2] == ".circleci" and lower in {"config.yml", "config.yaml"}


def _is_non_production_file(path: Path, root: Path) -> bool:
    """Return True for test suites, mock datasets, and VulnRevealer's own rule definitions."""
    try:
        if path.resolve() == Path(__file__).resolve():
            return True
    except OSError:
        pass

    rel = path.relative_to(root) if root.is_dir() else Path(path.name)
    rel_posix = rel.as_posix().lower()
    if rel_posix.endswith("workers/security/vulnrevealer/static_analyzer.py"):
        return True

    for dir_part in rel.parts[:-1]:
        lower_part = dir_part.lower()
        if lower_part in _NON_PROD_DIRS or lower_part.endswith(".tests"):
            return True

    lower_name = path.name.lower()
    stem = path.stem.lower()
    if lower_name in _MOCK_FILENAMES:
        return True
    if stem.endswith((".mock", "_mock", "-mock")):
        return True
    if lower_name.startswith("test_") or ".test." in lower_name or ".spec." in lower_name:
        return True
    if stem.endswith(("_test", "_tests")):
        return True
    return path.suffix.lower() == ".cs" and stem.endswith(("tests", "test"))


def _index_json_key_lines(content: str) -> dict[str, int]:
    """Map colon-separated JSON key paths (e.g. Asap:Identity:SigningKey) to 1-based line numbers."""
    key_lines: dict[str, int] = {}
    stack: list[tuple[str, str | None]] = []
    pending_key: str | None = None

    for match in _JSON_TOKEN_RE.finditer(content):
        token = match.group(0)
        if token == "{":
            stack.append(("{", pending_key))
            pending_key = None
        elif token == "[":
            stack.append(("[", pending_key))
            pending_key = None
        elif token in {"}", "]"}:
            if stack:
                stack.pop()
            pending_key = None
        elif token.endswith(":"):
            raw_key = token[:-1].rstrip()
            try:
                key = str(json.loads(raw_key))
            except json.JSONDecodeError:
                key = raw_key.strip('"')
            prefix = [k for _, k in stack if k is not None]
            full_path = ":".join([*prefix, key])
            key_lines[full_path] = content.count("\n", 0, match.start()) + 1
            pending_key = key
        else:
            pending_key = None

    return key_lines


def _iter_json_leaves(node: Any, prefix: str = "") -> list[tuple[str, Any]]:
    leaves: list[tuple[str, Any]] = []
    if isinstance(node, dict):
        for k, v in node.items():
            key_path = f"{prefix}:{k}" if prefix else str(k)
            if isinstance(v, (dict, list)):
                leaves.extend(_iter_json_leaves(v, key_path))
            else:
                leaves.append((key_path, v))
    elif isinstance(node, list):
        for item in node:
            if isinstance(item, (dict, list)):
                leaves.extend(_iter_json_leaves(item, prefix))
            else:
                leaves.append((prefix, item))
    return leaves


def _is_sensitive_appsettings_value(leaf_key: str, value: Any) -> bool:
    if not isinstance(value, str):
        return False
    stripped = value.strip()
    if not stripped or _PLACEHOLDER_VALUE_RE.match(stripped):
        return False
    lower_key = leaf_key.lower()
    if lower_key in _ASPNET_SECRET_KEYS:
        return True
    return lower_key == "connectionstring" and bool(_CONN_SECRET_RE.search(stripped))


def _scan_appsettings_json(
    content: str,
    rel: str,
    lower_name: str,
    *,
    only_rule_id: str | None = None,
) -> list[RawFinding]:
    """Inspect ASP.NET appsettings*.json with full value redaction."""
    try:
        parsed = json.loads(content)
    except json.JSONDecodeError:
        return []
    if not isinstance(parsed, dict):
        return []

    findings: list[RawFinding] = []
    key_lines = _index_json_key_lines(content)
    is_dev_file = ".development." in lower_name or ".local." in lower_name

    for key_path, value in _iter_json_leaves(parsed):
        leaf = key_path.rsplit(":", 1)[-1].lower()
        line_no = key_lines.get(key_path, 1)

        # 1. Hardcoded secrets / signing keys / credentials (full value redaction)
        if (
            (not only_rule_id or only_rule_id == "VR-CFG-ASPNET-SECRET")
            and _is_sensitive_appsettings_value(leaf, value)
        ):
            findings.append(
                RawFinding(
                    rule_id="VR-CFG-ASPNET-SECRET",
                    title=(
                        "Hardcoded Secret Key in Development appsettings"
                        if is_dev_file
                        else "Hardcoded Secret Key in ASP.NET Configuration"
                    ),
                    description=(
                        f"Configuration key '{key_path}' in {rel}:{line_no} defines a non-empty "
                        f"hardcoded secret value (value fully redacted)."
                    ),
                    domain="configuration",
                    category="Application Configuration",
                    severity="medium" if is_dev_file else "high",
                    location=f"{rel}:{line_no}",
                    cwe="CWE-798",
                    owasp="A02:2021",
                    cvss_score=5.9 if is_dev_file else 8.5,
                    confidence="high",
                    file_path=rel,
                    line_number=line_no,
                    evidence_summary=(
                        f'JSON key "{key_path}": "***REDACTED***" (non-empty secret configured)'
                    ),
                    remediation_steps=(
                        "Move secrets out of appsettings JSON into dotnet user-secrets (dev) "
                        "or environment variables / a secret manager (staging & production)."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

        # 2. Permissive AllowedHosts wildcard
        if (
            (not only_rule_id or only_rule_id == "VR-CFG-ASPNET-ALLOWED-HOSTS")
            and key_path.lower() == "allowedhosts"
            and isinstance(value, str)
            and "*" in [part.strip() for part in value.split(";")]
        ):
            findings.append(
                RawFinding(
                    rule_id="VR-CFG-ASPNET-ALLOWED-HOSTS",
                    title="Permissive AllowedHosts Wildcard in appsettings",
                    description=(
                        f"Configuration key '{key_path}' in {rel}:{line_no} permits wildcard host "
                        f"headers (value fully redacted)."
                    ),
                    domain="configuration",
                    category="Application Configuration",
                    severity="medium",
                    location=f"{rel}:{line_no}",
                    cwe="CWE-644",
                    owasp="A05:2021",
                    cvss_score=5.3,
                    confidence="high",
                    file_path=rel,
                    line_number=line_no,
                    evidence_summary=(
                        f'JSON key "{key_path}": "***REDACTED***" (wildcard host enabled)'
                    ),
                    remediation_steps=(
                        "Restrict AllowedHosts in environment overrides to explicit trusted "
                        "hostnames to prevent Host header injection."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

        # 3. EF Core EnableSensitiveDataLogging enabled
        is_true_flag = value is True or (isinstance(value, str) and value.strip().lower() == "true")
        if (
            (not only_rule_id or only_rule_id == "VR-CFG-ASPNET-SENSITIVE-LOGGING")
            and leaf == "enablesensitivedatalogging"
            and is_true_flag
        ):
            findings.append(
                RawFinding(
                    rule_id="VR-CFG-ASPNET-SENSITIVE-LOGGING",
                    title="EF Core EnableSensitiveDataLogging Enabled",
                    description=(
                        f"Configuration key '{key_path}' in {rel}:{line_no} enables logging of "
                        f"sensitive query parameters (value fully redacted)."
                    ),
                    domain="configuration",
                    category="Application Configuration",
                    severity="low" if is_dev_file else "high",
                    location=f"{rel}:{line_no}",
                    cwe="CWE-532",
                    owasp="A09:2021",
                    cvss_score=3.9 if is_dev_file else 7.5,
                    confidence="high",
                    file_path=rel,
                    line_number=line_no,
                    evidence_summary=(
                        f'JSON key "{key_path}": "***REDACTED***" (sensitive data logging enabled)'
                    ),
                    remediation_steps=(
                        "Ensure EnableSensitiveDataLogging remains disabled outside isolated "
                        "local debugging so PII and tokens never enter application logs."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

        # 4. RequireHttpsMetadata disabled
        is_false_flag = value is False or (
            isinstance(value, str) and value.strip().lower() == "false"
        )
        if (
            (not only_rule_id or only_rule_id == "VR-CFG-ASPNET-HTTPS-DISABLED")
            and leaf == "requirehttpsmetadata"
            and is_false_flag
        ):
            findings.append(
                RawFinding(
                    rule_id="VR-CFG-ASPNET-HTTPS-DISABLED",
                    title="RequireHttpsMetadata Disabled in appsettings",
                    description=(
                        f"Configuration key '{key_path}' in {rel}:{line_no} disables HTTPS "
                        f"requirement for authentication metadata (value fully redacted)."
                    ),
                    domain="configuration",
                    category="Application Configuration",
                    severity="medium" if is_dev_file else "high",
                    location=f"{rel}:{line_no}",
                    cwe="CWE-319",
                    owasp="A02:2021",
                    cvss_score=6.5 if is_dev_file else 7.4,
                    confidence="high",
                    file_path=rel,
                    line_number=line_no,
                    evidence_summary=(
                        f'JSON key "{key_path}": "***REDACTED***" (HTTPS metadata validation disabled)'
                    ),
                    remediation_steps=(
                        "Set RequireHttpsMetadata to true so OIDC/JWT discovery documents are "
                        "only retrieved over TLS."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

    return findings


def _scan_ci_workflow_yaml(
    content: str,
    rel: str,
    *,
    is_gh_workflow: bool,
    only_rule_id: str | None = None,
) -> list[RawFinding]:
    """Inspect CI workflow YAML files for permissions, injection, pinning, and secrets."""
    findings: list[RawFinding] = []
    lines = content.splitlines()

    # 1. Missing explicit permissions block (GitHub Actions)
    if (
        is_gh_workflow
        and (not only_rule_id or only_rule_id == "VR-CFG-CI-PERMISSIONS")
        and not _CI_PERMISSIONS_DECL_RE.search(content)
    ):
        findings.append(
            RawFinding(
                rule_id="VR-CFG-CI-PERMISSIONS",
                title="GitHub Actions Workflow Missing Explicit permissions Block",
                description=(
                    f"{rel} does not declare a top-level or job-level least-privilege "
                    f"'permissions:' block for GITHUB_TOKEN."
                ),
                domain="configuration",
                category="CI/CD Security",
                severity="medium",
                location=f"{rel}:1",
                cwe="CWE-250",
                owasp="A05:2021",
                cvss_score=5.3,
                confidence="high",
                file_path=rel,
                line_number=1,
                evidence_summary="No 'permissions:' declaration found in workflow file.",
                remediation_steps=(
                    "Declare explicit least-privilege permissions (e.g. `permissions: "
                    "{ contents: read }`) at the workflow or job level."
                ),
                redacted=True,
            ).with_fingerprint()
        )

    # 2. Risky pull_request_target + untrusted PR head checkout
    if (
        is_gh_workflow
        and (not only_rule_id or only_rule_id == "VR-CFG-CI-PULL-REQUEST-TARGET")
        and _CI_PR_TARGET_RE.search(content)
        and _CI_PR_HEAD_CHECKOUT_RE.search(content)
    ):
        pr_line = next(
            (i for i, ln in enumerate(lines, start=1) if _CI_PR_TARGET_RE.search(ln)),
            1,
        )
        findings.append(
            RawFinding(
                rule_id="VR-CFG-CI-PULL-REQUEST-TARGET",
                title="Untrusted PR Head Checkout in pull_request_target Workflow",
                description=(
                    f"{rel}:{pr_line} combines pull_request_target with checking out the "
                    f"untrusted PR head ref."
                ),
                domain="configuration",
                category="CI/CD Security",
                severity="high",
                location=f"{rel}:{pr_line}",
                cwe="CWE-829",
                owasp="A08:2021",
                cvss_score=8.8,
                confidence="high",
                file_path=rel,
                line_number=pr_line,
                evidence_summary="pull_request_target paired with github.event.pull_request.head checkout.",
                remediation_steps=(
                    "Use `pull_request` for untrusted code execution, or avoid checking out "
                    "untrusted PR head commits in privileged `pull_request_target` workflows."
                ),
                redacted=True,
            ).with_fingerprint()
        )

    unpinned_actions: list[tuple[int, str]] = []
    in_run_block = False
    run_block_indent = 0

    for idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue

        indent = len(line) - len(line.lstrip(" "))
        if in_run_block and indent <= run_block_indent:
            in_run_block = False

        # 3. Overly permissive write-all permissions
        if (
            (not only_rule_id or only_rule_id == "VR-CFG-CI-PERMISSIONS-WRITE-ALL")
            and _CI_PERMISSIONS_WRITE_ALL_RE.search(line)
        ):
            findings.append(
                RawFinding(
                    rule_id="VR-CFG-CI-PERMISSIONS-WRITE-ALL",
                    title="Overly Broad CI Token Permissions (write-all)",
                    description=f"{rel}:{idx} grants `permissions: write-all` to GITHUB_TOKEN.",
                    domain="configuration",
                    category="CI/CD Security",
                    severity="high",
                    location=f"{rel}:{idx}",
                    cwe="CWE-250",
                    owasp="A05:2021",
                    cvss_score=7.8,
                    confidence="high",
                    file_path=rel,
                    line_number=idx,
                    evidence_summary="permissions: write-all",
                    remediation_steps=(
                        "Replace `write-all` with minimal scoped permissions required by each job."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

        # 4. Script injection via untrusted GitHub event expressions in run: commands
        run_match = _CI_RUN_LINE_RE.match(line)
        check_run_line = in_run_block
        if run_match:
            run_indent = len(run_match.group(1))
            run_rhs = run_match.group(2).strip()
            check_run_line = True
            if run_rhs in {"|", "|-", "|+", ">", ">-", ">+"}:
                in_run_block = True
                run_block_indent = run_indent
            else:
                in_run_block = False

        if (
            check_run_line
            and (not only_rule_id or only_rule_id == "VR-CFG-CI-SCRIPT-INJECTION")
            and _CI_UNTRUSTED_EXPR_RE.search(line)
        ):
            findings.append(
                RawFinding(
                    rule_id="VR-CFG-CI-SCRIPT-INJECTION",
                    title="Potential Script Injection via Untrusted GitHub Context in run Step",
                    description=(
                        f"{rel}:{idx} interpolates an untrusted GitHub event expression directly "
                        f"inside a shell `run:` command."
                    ),
                    domain="configuration",
                    category="CI/CD Security",
                    severity="high",
                    location=f"{rel}:{idx}",
                    cwe="CWE-78",
                    owasp="A03:2021",
                    cvss_score=8.4,
                    confidence="high",
                    file_path=rel,
                    line_number=idx,
                    evidence_summary=_redact_line(line),
                    remediation_steps=(
                        "Pass untrusted GitHub context values via an intermediate `env:` variable "
                        "and quote it in the shell rather than interpolating `${{ ... }}` inline."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

        # 5. Unpinned GitHub Actions uses:
        if is_gh_workflow:
            uses_match = _CI_USES_RE.match(line)
            if uses_match:
                action_ref = uses_match.group(1)
                if (
                    not action_ref.startswith("./")
                    and "@sha256:" not in action_ref
                    and "@" in action_ref
                    and not _CI_SHA_PIN_RE.search(action_ref)
                ):
                    unpinned_actions.append((idx, action_ref))

        # 6. Unsafe curl | bash inside CI steps
        if (not only_rule_id or only_rule_id == "VR-CODE-005") and _CURL_PIPE_SHELL_RE.search(line):
            findings.append(
                RawFinding(
                    rule_id="VR-CODE-005",
                    title="Unsafe Remote Script Pipe (curl | bash)",
                    description=f"CI workflow {rel}:{idx} pipes a remote script directly to a shell.",
                    domain="configuration",
                    category="CI/CD Security",
                    severity="high",
                    location=f"{rel}:{idx}",
                    cwe="CWE-494",
                    owasp="A08:2021",
                    cvss_score=8.0,
                    confidence="medium",
                    file_path=rel,
                    line_number=idx,
                    evidence_summary=_redact_line(line),
                    remediation_steps=(
                        "Install pinned, checksum-verified artifacts instead of piping remote "
                        "scripts directly to a shell."
                    ),
                    redacted=True,
                ).with_fingerprint()
            )

        # 7. Hardcoded secrets in CI YAML (ignoring ${{ secrets.* }} references)
        if not _CI_SECRET_REF_RE.search(line):
            for rule_id, title, pattern, cwe, owasp, cvss in _SECRET_RULES:
                if only_rule_id and rule_id != only_rule_id:
                    continue
                if pattern.search(line):
                    findings.append(
                        RawFinding(
                            rule_id=rule_id,
                            title=title,
                            description=(
                                f"Detected potential hardcoded secret matching {rule_id} "
                                f"in CI workflow {rel}:{idx}."
                            ),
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
                            evidence_summary=_redact_yaml_secret_line(line),
                            remediation_steps=(
                                "Rotate the exposed credential and reference it through CI secrets "
                                "(e.g. `${{ secrets.NAME }}`)."
                            ),
                            redacted=True,
                        ).with_fingerprint()
                    )

    if unpinned_actions and (not only_rule_id or only_rule_id == "VR-CFG-CI-UNPINNED-ACTION"):
        first_line, first_ref = unpinned_actions[0]
        findings.append(
            RawFinding(
                rule_id="VR-CFG-CI-UNPINNED-ACTION",
                title="Unpinned Third-Party or GitHub Action Tag Reference",
                description=(
                    f"{rel}:{first_line} references {len(unpinned_actions)} GitHub Action(s) by "
                    f"mutable tag instead of an immutable 40-character commit SHA."
                ),
                domain="configuration",
                category="CI/CD Supply Chain",
                severity="low",
                location=f"{rel}:{first_line}",
                cwe="CWE-1104",
                owasp="A08:2021",
                cvss_score=3.7,
                confidence="high",
                file_path=rel,
                line_number=first_line,
                evidence_summary=(
                    f"Found {len(unpinned_actions)} unpinned action reference(s), "
                    f"starting with {first_ref}."
                ),
                remediation_steps=(
                    "Pin GitHub Actions `uses:` references to immutable 40-character commit SHAs "
                    "(with version tags in trailing comments)."
                ),
                redacted=True,
            ).with_fingerprint()
        )

    return findings


def _iter_scannable_files(
    root: Path,
    *,
    exclude_non_production: bool = True,
) -> tuple[list[Path], int]:
    if root.is_file():
        if root.name == ".env" or root.name.startswith(".env."):
            return [], 0
        return [root], 0
    files: list[Path] = []
    excluded_non_prod = 0
    if not root.exists():
        return files, 0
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
        eligible = (
            path.suffix.lower() in _CODE_EXTENSIONS
            or lower_name in _CONFIG_FILENAMES
            or lower_name.endswith(".dockerfile")
            or _is_appsettings_file(path)
            or _is_ci_workflow_file(path, root)
        )
        if not eligible:
            continue
        if exclude_non_production and _is_non_production_file(path, root):
            excluded_non_prod += 1
            continue
        files.append(path)
    return files, excluded_non_prod


def scan_local_code(
    root: Path,
    *,
    only_rule_id: str | None = None,
    exclude_non_production: bool = True,
) -> tuple[list[RawFinding], list[CoverageEntry]]:
    """Run deterministic local code, secret, appsettings, CI, and dependency checks."""
    findings: list[RawFinding] = []
    coverage: list[CoverageEntry] = []
    files, excluded_non_prod = _iter_scannable_files(
        root,
        exclude_non_production=exclude_non_production,
    )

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
    container_hits = 0
    app_ci_hits = 0
    dep_hits = 0
    code_files_scanned = 0
    appsettings_scanned = 0
    ci_workflows_scanned = 0

    for file_path in files:
        try:
            content = file_path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue

        rel_path = file_path.relative_to(root) if root.is_dir() else Path(file_path.name)
        rel = rel_path.as_posix()
        lines = content.splitlines()
        lower_name = file_path.name.lower()

        # Dedicated ASP.NET appsettings*.json analyzer (full value redaction; no raw lines exposed)
        if _is_appsettings_file(file_path):
            appsettings_scanned += 1
            cfg_findings = _scan_appsettings_json(
                content,
                rel,
                lower_name,
                only_rule_id=only_rule_id,
            )
            app_ci_hits += len(cfg_findings)
            findings.extend(cfg_findings)
            continue

        # Dedicated CI workflow YAML analyzer (.github/workflows/*.yml, GitLab CI, etc.)
        if _is_ci_workflow_file(file_path, root):
            ci_workflows_scanned += 1
            ci_findings = _scan_ci_workflow_yaml(
                content,
                rel,
                is_gh_workflow=_is_github_workflow(rel_path),
                only_rule_id=only_rule_id,
            )
            app_ci_hits += len(ci_findings)
            findings.extend(ci_findings)
            continue

        code_files_scanned += 1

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
                            description=(
                                f"Detected potential hardcoded secret matching {rule_id} "
                                f"in {rel}:{idx}."
                            ),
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
                            remediation_steps=(
                                "Rotate the exposed credential immediately and load it from an "
                                "approved secret manager."
                            ),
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

        # 2b. Tightened SQL query concatenation rule (VR-CODE-004)
        if not only_rule_id or only_rule_id == "VR-CODE-004":
            for idx, line in enumerate(lines, start=1):
                if _matches_sql_concatenation(line):
                    code_hits += 1
                    findings.append(
                        RawFinding(
                            rule_id="VR-CODE-004",
                            title="Potential SQL Query Concatenation",
                            description=(
                                f"Static deterministic rule VR-CODE-004 matched SQL clause with "
                                f"dynamic interpolation/concatenation in {rel}:{idx}."
                            ),
                            domain="api",
                            category="Insecure Code Pattern",
                            severity="high",
                            location=f"{rel}:{idx}",
                            cwe="CWE-89",
                            owasp="A03:2021",
                            cvss_score=8.8,
                            confidence="high",
                            file_path=rel,
                            line_number=idx,
                            evidence_summary=_redact_line(line),
                            remediation_steps=(
                                "Use parameterized queries or prepared statements instead of "
                                "string interpolation."
                            ),
                            redacted=True,
                        ).with_fingerprint()
                    )

        # 3. Container / Dockerfile hygiene
        if lower_name == "dockerfile" or lower_name.endswith(".dockerfile"):
            if (not only_rule_id or only_rule_id == "VR-CFG-DOCKER-ROOT") and not re.search(
                r"(?m)^\s*USER\s+(?!root\b)\S+", content
            ):
                container_hits += 1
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
                        remediation_steps=(
                            "Create a dedicated low-privilege user and add a `USER <non-root>` "
                            "instruction."
                        ),
                    ).with_fingerprint()
                )

            if (not only_rule_id or only_rule_id == "VR-CFG-DOCKER-LATEST") and re.search(
                r"(?m)^\s*FROM\s+\S+:latest\b", content
            ):
                container_hits += 1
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
                        remediation_steps=(
                            "Pin base images to a specific version tag or immutable SHA-256 digest."
                        ),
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
                                    description=(
                                        f"Package '{dep_name}' in {rel} uses an unpinned spec "
                                        f"'{version_spec}'."
                                    ),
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
                                    remediation_steps=(
                                        "Pin the dependency to an explicit tested version range "
                                        "and commit the lockfile."
                                    ),
                                ).with_fingerprint()
                            )

    scope_note = (
        f" (excluded {excluded_non_prod} non-production test/mock/rule file(s))"
        if exclude_non_production
        else " (including non-production test/mock/rule files)"
    )

    coverage.extend(
        [
            CoverageEntry(
                check_id="static.secrets",
                domain="secrets",
                target=str(root),
                outcome="finding-reported" if secret_hits else "no-issue-found",
                detail=f"Scanned {code_files_scanned} code file(s){scope_note}; {secret_hits} finding(s).",
            ),
            CoverageEntry(
                check_id="static.code_patterns",
                domain="web",
                target=str(root),
                outcome="finding-reported" if code_hits else "no-issue-found",
                detail=f"Scanned {code_files_scanned} code file(s){scope_note}; {code_hits} finding(s).",
            ),
            CoverageEntry(
                check_id="static.container_config",
                domain="container",
                target=str(root),
                outcome="finding-reported" if container_hits else "no-issue-found",
                detail=f"Checked container/config hygiene; {container_hits} finding(s).",
            ),
            CoverageEntry(
                check_id="static.app_and_ci_config",
                domain="configuration",
                target=str(root),
                outcome="finding-reported" if app_ci_hits else "no-issue-found",
                detail=(
                    f"Checked {appsettings_scanned} appsettings*.json and "
                    f"{ci_workflows_scanned} CI workflow file(s); {app_ci_hits} finding(s)."
                ),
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
