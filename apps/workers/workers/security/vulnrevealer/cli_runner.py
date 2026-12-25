"""Isolated CLI entrypoint invoked inside RestrictedSubprocess or DockerSandbox."""

from __future__ import annotations

import json
import sys
from typing import Any

from .adapters import EngineAdapterRegistry
from .models import ScanAuthorization, ScanRequest, ScanTarget


def _parse_request(data: dict[str, Any]) -> ScanRequest:
    auth_raw = data["authorization"]
    auth = ScanAuthorization(
        authorized_by=str(auth_raw["authorized_by"]),
        scope_statement=str(auth_raw["scope_statement"]),
        allowed_hosts=tuple(str(h) for h in auth_raw.get("allowed_hosts", [])),
        allowed_paths=tuple(str(p) for p in auth_raw.get("allowed_paths", [])),
        confirmed_at=str(auth_raw.get("confirmed_at", "")),
        reference_ticket=auth_raw.get("reference_ticket"),
    )
    targets = tuple(
        ScanTarget(
            label=str(t["label"]),
            type=str(t["type"]),
            identifier=str(t["identifier"]),
        )
        for t in data.get("targets", [])
    )
    return ScanRequest(
        scan_id=str(data["scan_id"]),
        tenant_id=str(data["tenant_id"]),
        name=str(data["name"]),
        targets=targets,
        authorization=auth,
        engine=str(data.get("engine", "vulnrevealer-deterministic")),
        execution_mode=data.get("execution_mode", "hybrid-safe"),
        isolation_mode=data.get("isolation_mode", "restricted-subprocess"),
        report_language=data.get("report_language", "ar"),
        domains=tuple(str(d) for d in data.get("domains", [])),
        timeout_seconds=int(data.get("timeout_seconds", 120)),
        baseline_scan_id=data.get("baseline_scan_id"),
        target_finding_fingerprint=data.get("target_finding_fingerprint"),
        target_rule_id=data.get("target_rule_id"),
        include_non_production=bool(data.get("include_non_production", False)),
    )


def main() -> int:
    raw = sys.stdin.read()
    data = json.loads(raw)
    request = _parse_request(data)
    registry = EngineAdapterRegistry()
    adapter = registry.resolve(request.engine)
    result = adapter.run(request)
    sys.stdout.write(json.dumps(result.to_dict(), ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
