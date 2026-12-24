"""Safe, non-intrusive passive Web & API security analyzer for VulnRevealer.

Performs read-only GET requests only (never sends exploitation payloads or state-mutating verbs)
and enforces SSRF/scope checks before fetching. Supports an injectable HttpFetcher for offline tests.
"""

from __future__ import annotations

import json
import urllib.request
from dataclasses import dataclass
from typing import Protocol
from urllib.parse import urlsplit

from .models import CoverageEntry, RawFinding, ScanAuthorization
from .scope_guard import validate_web_target


@dataclass(frozen=True, slots=True)
class PassiveHttpResponse:
    url: str
    status_code: int
    headers: dict[str, str]
    body_excerpt: str = ""
    set_cookies: tuple[str, ...] = ()


class HttpFetcher(Protocol):
    def get(self, url: str, *, timeout_seconds: int = 10) -> PassiveHttpResponse: ...


class StdlibPassiveHttpFetcher:
    """Read-only HTTP(S) GET fetcher with strict timeout and size cap."""

    def get(self, url: str, *, timeout_seconds: int = 10) -> PassiveHttpResponse:
        req = urllib.request.Request(
            url,
            method="GET",
            headers={"User-Agent": "AssuranceHub-VulnRevealer/1.0 (Passive-Safe)"},
        )
        with urllib.request.urlopen(req, timeout=timeout_seconds) as resp:  # noqa: S310
            raw_headers = {k.lower(): v for k, v in resp.headers.items()}
            cookies = tuple(resp.headers.get_all("Set-Cookie") or ())
            body = resp.read(64 * 1024).decode("utf-8", errors="ignore")
            return PassiveHttpResponse(
                url=resp.geturl(),
                status_code=int(resp.status),
                headers=raw_headers,
                body_excerpt=body,
                set_cookies=cookies,
            )


def scan_passive_web_api(
    url: str,
    authorization: ScanAuthorization,
    *,
    fetcher: HttpFetcher | None = None,
    only_rule_id: str | None = None,
) -> tuple[list[RawFinding], list[CoverageEntry], int]:
    """Run safe passive security checks on an authorized HTTP(S) URL or API endpoint."""
    safe_url = validate_web_target(url, authorization)
    client = fetcher or StdlibPassiveHttpFetcher()
    findings: list[RawFinding] = []
    coverage: list[CoverageEntry] = []

    parsed = urlsplit(safe_url)
    response = client.get(safe_url)
    headers = {k.lower(): v for k, v in response.headers.items()}
    requests_sent = 1

    # 1. Plaintext HTTP transport
    if parsed.scheme == "http" and (not only_rule_id or only_rule_id == "VR-WEB-HTTPS"):
        findings.append(
            RawFinding(
                rule_id="VR-WEB-HTTPS",
                title="Target Endpoint Uses Unencrypted HTTP",
                description=f"Endpoint {safe_url} is served over plaintext HTTP instead of HTTPS.",
                domain="web",
                category="Transport Security",
                severity="high",
                location=safe_url,
                cwe="CWE-319",
                owasp="A02:2021",
                cvss_score=7.4,
                confidence="high",
                url=safe_url,
                evidence_summary=f"Scheme: http (status {response.status_code})",
                remediation_steps="Enforce HTTPS across all endpoints and redirect HTTP traffic with 301/308.",
            ).with_fingerprint()
        )

    # 2. Missing security headers
    required_headers: tuple[tuple[str, str, str, str, str, str, float, str], ...] = (
        (
            "VR-WEB-HSTS",
            "strict-transport-security",
            "Missing Strict-Transport-Security (HSTS) Header",
            "medium",
            "CWE-319",
            "A05:2021",
            5.3,
            "Add `Strict-Transport-Security: max-age=31536000; includeSubDomains` on HTTPS responses.",
        ),
        (
            "VR-WEB-CSP",
            "content-security-policy",
            "Missing Content-Security-Policy (CSP) Header",
            "medium",
            "CWE-693",
            "A05:2021",
            5.4,
            "Define a restrictive Content-Security-Policy limiting script and frame sources.",
        ),
        (
            "VR-WEB-NOSNIFF",
            "x-content-type-options",
            "Missing X-Content-Type-Options: nosniff Header",
            "low",
            "CWE-16",
            "A05:2021",
            3.7,
            "Set `X-Content-Type-Options: nosniff` on all HTTP responses.",
        ),
        (
            "VR-WEB-CLICKJACK",
            "x-frame-options",
            "Missing Clickjacking Protection (X-Frame-Options / frame-ancestors)",
            "low",
            "CWE-1021",
            "A05:2021",
            4.3,
            "Set `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`.",
        ),
    )

    header_hits = 0
    for rule_id, header_name, title, severity, cwe, owasp, cvss, remediation in required_headers:
        if only_rule_id and rule_id != only_rule_id:
            continue
        if rule_id == "VR-WEB-HSTS" and parsed.scheme != "https":
            continue
        if rule_id == "VR-WEB-CLICKJACK" and "frame-ancestors" in headers.get("content-security-policy", "").lower():
            continue
        val = headers.get(header_name, "").strip()
        missing = not val or (header_name == "x-content-type-options" and val.lower() != "nosniff")
        if missing:
            header_hits += 1
            findings.append(
                RawFinding(
                    rule_id=rule_id,
                    title=title,
                    description=f"Passive inspection of {safe_url} found header '{header_name}' absent or misconfigured.",
                    domain="web",
                    category="Security Headers",
                    severity=severity,  # type: ignore[arg-type]
                    location=safe_url,
                    cwe=cwe,
                    owasp=owasp,
                    cvss_score=cvss,
                    confidence="high",
                    url=safe_url,
                    evidence_summary=f"HTTP {response.status_code}; {header_name}='{val or '<absent>'}'",
                    remediation_steps=remediation,
                ).with_fingerprint()
            )

    # 3. Overly permissive CORS with credentials
    acao = headers.get("access-control-allow-origin", "").strip()
    acac = headers.get("access-control-allow-credentials", "").strip().lower()
    cors_hit = False
    if (not only_rule_id or only_rule_id == "VR-API-CORS") and acao == "*" and acac == "true":
        cors_hit = True
        findings.append(
            RawFinding(
                rule_id="VR-API-CORS",
                title="Permissive CORS Wildcard Combined With Credentials",
                description=f"{safe_url} responds with Access-Control-Allow-Origin: * alongside Allow-Credentials: true.",
                domain="api",
                category="CORS Misconfiguration",
                severity="high",
                location=safe_url,
                cwe="CWE-942",
                owasp="A05:2021",
                cvss_score=7.5,
                confidence="high",
                url=safe_url,
                evidence_summary="Access-Control-Allow-Origin: *; Access-Control-Allow-Credentials: true",
                remediation_steps="Replace wildcard CORS with an explicit allowlist of trusted origins.",
            ).with_fingerprint()
        )

    # 4. Insecure cookie flags
    cookie_hits = 0
    if not only_rule_id or only_rule_id == "VR-AUTH-COOKIE":
        for cookie in response.set_cookies:
            lower_cookie = cookie.lower()
            cookie_name = cookie.split("=", 1)[0].strip()
            missing_flags = [
                flag
                for flag in ("httponly", "secure", "samesite")
                if flag not in lower_cookie
            ]
            if missing_flags:
                cookie_hits += 1
                findings.append(
                    RawFinding(
                        rule_id="VR-AUTH-COOKIE",
                        title=f"Cookie '{cookie_name}' Missing Hardening Flags",
                        description=f"Set-Cookie for '{cookie_name}' on {safe_url} lacks {', '.join(missing_flags)}.",
                        domain="authentication",
                        category="Session Hardening",
                        severity="medium",
                        location=f"{safe_url}#cookie:{cookie_name}",
                        cwe="CWE-614",
                        owasp="A07:2021",
                        cvss_score=5.4,
                        confidence="high",
                        url=safe_url,
                        evidence_summary=f"Cookie '{cookie_name}' missing flags: {', '.join(missing_flags)} (value redacted)",
                        remediation_steps="Add Secure, HttpOnly, and SameSite=Lax/Strict attributes to session cookies.",
                    ).with_fingerprint()
                )

    # 5. Passive OpenAPI / Swagger JSON hygiene if endpoint returns an OpenAPI document
    api_spec_hits = 0
    if (
        (not only_rule_id or only_rule_id == "VR-API-OPENAPI-AUTH")
        and response.body_excerpt.lstrip().startswith("{")
    ):
        try:
            doc = json.loads(response.body_excerpt)
        except json.JSONDecodeError:
            doc = None
        if isinstance(doc, dict) and ("openapi" in doc or "swagger" in doc):
            has_security = bool(doc.get("security") or (doc.get("components") or {}).get("securitySchemes"))
            if not has_security:
                api_spec_hits += 1
                findings.append(
                    RawFinding(
                        rule_id="VR-API-OPENAPI-AUTH",
                        title="OpenAPI Specification Declares No Security Schemes",
                        description=f"OpenAPI document at {safe_url} declares neither global security nor components.securitySchemes.",
                        domain="api",
                        category="API Authentication Design",
                        severity="medium",
                        location=safe_url,
                        cwe="CWE-306",
                        owasp="API2:2023",
                        cvss_score=6.1,
                        confidence="high",
                        url=safe_url,
                        evidence_summary="OpenAPI document missing securitySchemes definition.",
                        remediation_steps="Define explicit authentication schemes in components.securitySchemes and enforce them per operation.",
                    ).with_fingerprint()
                )

    coverage.extend(
        [
            CoverageEntry(
                check_id="passive.web.headers",
                domain="web",
                target=safe_url,
                outcome="finding-reported" if header_hits else "no-issue-found",
                detail=f"Evaluated security headers on HTTP {response.status_code}.",
            ),
            CoverageEntry(
                check_id="passive.api.cors",
                domain="api",
                target=safe_url,
                outcome="finding-reported" if cors_hit else "no-issue-found",
                detail="Evaluated CORS origin/credentials headers.",
            ),
            CoverageEntry(
                check_id="passive.auth.cookies",
                domain="authentication",
                target=safe_url,
                outcome="finding-reported" if cookie_hits else "no-issue-found",
                detail=f"Inspected {len(response.set_cookies)} Set-Cookie header(s).",
            ),
            CoverageEntry(
                check_id="passive.api.openapi",
                domain="api",
                target=safe_url,
                outcome="finding-reported" if api_spec_hits else "no-issue-found",
                detail="Checked response for passive OpenAPI security scheme declarations.",
            ),
        ]
    )

    return findings, coverage, requests_sent
