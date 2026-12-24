"""Authorization, SSRF, and path-traversal guardrails for VulnRevealer."""

from __future__ import annotations

import ipaddress
from pathlib import Path
from urllib.parse import urlsplit

from .models import ScanAuthorization, ScanRequest, ScanTarget

_CODE_TARGET_TYPES = frozenset({"repository", "project", "local-code"})
_WEB_TARGET_TYPES = frozenset({"url", "api", "domain", "application"})


class ScopeViolationError(ValueError):
    """Raised when a scan request fails authorization, scope, or SSRF validation."""


def is_forbidden_host(host: str) -> bool:
    normalized = host.strip().rstrip(".").lower()
    if not normalized:
        return True
    if normalized in {"localhost", "metadata.google.internal"}:
        return True
    if normalized.endswith((".localhost", ".local", ".internal")):
        return True

    try:
        ip = ipaddress.ip_address(normalized)
    except ValueError:
        return False

    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped

    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def _matches_host(host: str, pattern: str) -> bool:
    allowed = pattern.strip().rstrip(".").lower()
    if not allowed:
        return False
    if allowed.startswith("*."):
        suffix = allowed[1:]
        return host.endswith(suffix) and len(host) > len(suffix)
    return host == allowed


def validate_web_target(url: str, authorization: ScanAuthorization) -> str:
    raw = url.strip()
    if not raw or any(ch.isspace() for ch in raw) or "\\" in raw:
        raise ScopeViolationError("Target URL contains invalid whitespace or backslashes.")

    parsed = urlsplit(raw)
    if parsed.scheme not in {"http", "https"}:
        raise ScopeViolationError("Only HTTP and HTTPS targets are permitted.")
    if parsed.username is not None or parsed.password is not None:
        raise ScopeViolationError("Embedded credentials in URLs are forbidden.")

    host = (parsed.hostname or "").strip().rstrip(".").lower()
    if is_forbidden_host(host):
        raise ScopeViolationError(f"Host '{host}' is blocked by SSRF protection.")

    if not authorization.allowed_hosts:
        raise ScopeViolationError("Web/API scans require explicit allowed_hosts authorization.")

    if not any(_matches_host(host, entry) for entry in authorization.allowed_hosts):
        raise ScopeViolationError(f"Host '{host}' is outside the authorized allowed_hosts scope.")

    return raw


def validate_code_target(path_str: str, authorization: ScanAuthorization) -> Path:
    raw = path_str.strip()
    if not raw or "\x00" in raw:
        raise ScopeViolationError("Invalid code target path.")
    if ".." in Path(raw).parts:
        raise ScopeViolationError("Path traversal ('..') is forbidden in code target paths.")

    resolved = Path(raw).resolve()
    if authorization.allowed_paths:
        allowed_roots = [Path(p).resolve() for p in authorization.allowed_paths if p.strip()]
        if not any(
            resolved == root or root in resolved.parents
            for root in allowed_roots
        ):
            raise ScopeViolationError(f"Code target '{raw}' is outside authorized allowed_paths.")

    return resolved


def validate_scan_request(request: ScanRequest) -> None:
    auth = request.authorization
    if not auth.authorized_by.strip():
        raise ScopeViolationError("Authorization must identify who approved the scan.")
    if len(auth.scope_statement.strip()) < 8:
        raise ScopeViolationError("Authorization scope statement must be at least 8 characters.")
    if not request.targets:
        raise ScopeViolationError("At least one scan target is required.")

    for target in request.targets:
        _validate_single_target(request.execution_mode, target, auth)


def _validate_single_target(mode: str, target: ScanTarget, auth: ScanAuthorization) -> None:
    ttype = target.type.strip().lower()
    if ttype in _CODE_TARGET_TYPES:
        if mode == "passive-web-api":
            raise ScopeViolationError("passive-web-api mode accepts URL/API targets only.")
        validate_code_target(target.identifier, auth)
    elif ttype in _WEB_TARGET_TYPES:
        if mode == "static-code":
            raise ScopeViolationError("static-code mode accepts local code targets only.")
        validate_web_target(target.identifier, auth)
    else:
        raise ScopeViolationError(f"Unsupported target type '{target.type}'.")
