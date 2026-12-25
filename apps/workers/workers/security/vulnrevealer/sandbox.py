"""Isolated execution backends for VulnRevealer.

- `RestrictedSubprocessBackend`: scrubbed environment (no inherited API keys/.env),
  strict timeout, JSON stdin/stdout IPC — used for local deterministic testing.
- `DockerSandboxBackend`: hardened non-root container invocation builder/runner
  (`--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges`, resource caps,
  read-only mounts, `--network=none` for static scans) — ready for real execution
  once explicitly approved.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

from .models import ScanRequest
from .scope_guard import validate_scan_request

_SCRUBBED_ENV_ALLOWLIST = ("PATH", "SYSTEMROOT", "COMSPEC", "TEMP", "TMP", "LANG", "LC_ALL")


class SandboxBackend(Protocol):
    name: str

    def run_isolated(self, request: ScanRequest) -> dict[str, Any]: ...


def serialize_scan_request(request: ScanRequest) -> dict[str, Any]:
    return {
        "scan_id": request.scan_id,
        "tenant_id": request.tenant_id,
        "name": request.name,
        "engine": request.engine,
        "execution_mode": request.execution_mode,
        "isolation_mode": request.isolation_mode,
        "report_language": request.report_language,
        "domains": list(request.domains),
        "timeout_seconds": request.timeout_seconds,
        "baseline_scan_id": request.baseline_scan_id,
        "target_finding_fingerprint": request.target_finding_fingerprint,
        "target_rule_id": request.target_rule_id,
        "include_non_production": request.include_non_production,
        "targets": [
            {"label": t.label, "type": t.type, "identifier": t.identifier}
            for t in request.targets
        ],
        "authorization": {
            "authorized_by": request.authorization.authorized_by,
            "scope_statement": request.authorization.scope_statement,
            "allowed_hosts": list(request.authorization.allowed_hosts),
            "allowed_paths": list(request.authorization.allowed_paths),
            "confirmed_at": request.authorization.confirmed_at,
            "reference_ticket": request.authorization.reference_ticket,
        },
    }


def build_scrubbed_env(workers_root: Path) -> dict[str, str]:
    """Build a minimal child environment that strips all API keys and secrets."""
    env = {k: os.environ[k] for k in _SCRUBBED_ENV_ALLOWLIST if k in os.environ}
    env["PYTHONPATH"] = str(workers_root)
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    env["PYTHONUTF8"] = "1"
    return env


@dataclass(frozen=True, slots=True)
class RestrictedSubprocessBackend:
    """Executes VulnRevealer in an isolated child process with scrubbed environment."""

    workers_root: Path
    name: str = "restricted-subprocess"

    def run_isolated(self, request: ScanRequest) -> dict[str, Any]:
        validate_scan_request(request)
        payload = json.dumps(serialize_scan_request(request), ensure_ascii=False)
        env = build_scrubbed_env(self.workers_root)

        proc = subprocess.run(
            [sys.executable, "-m", "workers.security.vulnrevealer.cli_runner"],
            input=payload,
            capture_output=True,
            text=True,
            encoding="utf-8",
            env=env,
            cwd=str(self.workers_root),
            timeout=max(5, request.timeout_seconds),
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(
                f"Isolated VulnRevealer subprocess failed (exit {proc.returncode}): {proc.stderr.strip()}"
            )
        return json.loads(proc.stdout)  # type: ignore[no-any-return]


@dataclass(frozen=True, slots=True)
class DockerSandboxBackend:
    """Hardened Docker sandbox backend for production execution."""

    image: str = "asap/vulnrevealer-sandbox:1.0.0"
    cpus: str = "1.0"
    memory: str = "512m"
    pids_limit: int = 64
    name: str = "docker-sandbox"

    def build_command(self, request: ScanRequest) -> list[str]:
        validate_scan_request(request)
        has_web_target = any(
            t.type.strip().lower() in {"url", "api", "domain", "application"}
            for t in request.targets
        )
        cmd = [
            "docker",
            "run",
            "--rm",
            "-i",
            "--read-only",
            "--tmpfs",
            "/tmp:rw,noexec,nosuid,size=64m",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges:true",
            "--user",
            "10001:10001",
            "--cpus",
            self.cpus,
            "--memory",
            self.memory,
            "--pids-limit",
            str(self.pids_limit),
            "--network",
            "bridge" if has_web_target else "none",
        ]

        for idx, target in enumerate(request.targets):
            if target.type.strip().lower() in {"repository", "project", "local-code"}:
                host_path = str(Path(target.identifier).resolve())
                cmd.extend(["-v", f"{host_path}:/workspace/target-{idx}:ro"])

        cmd.extend([self.image, "python", "-m", "workers.security.vulnrevealer.cli_runner"])
        return cmd

    def run_isolated(self, request: ScanRequest) -> dict[str, Any]:
        cmd = self.build_command(request)
        remapped_targets = []
        for idx, t in enumerate(request.targets):
            if t.type.strip().lower() in {"repository", "project", "local-code"}:
                remapped_targets.append({"label": t.label, "type": t.type, "identifier": f"/workspace/target-{idx}"})
            else:
                remapped_targets.append({"label": t.label, "type": t.type, "identifier": t.identifier})

        data = serialize_scan_request(request)
        data["targets"] = remapped_targets
        if data["authorization"]["allowed_paths"]:
            data["authorization"]["allowed_paths"] = ["/workspace"]

        proc = subprocess.run(
            cmd,
            input=json.dumps(data, ensure_ascii=False),
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=max(10, request.timeout_seconds),
            check=False,
        )
        if proc.returncode != 0:
            raise RuntimeError(
                f"Docker sandbox exited with code {proc.returncode}: {proc.stderr.strip()}"
            )
        return json.loads(proc.stdout)  # type: ignore[no-any-return]
