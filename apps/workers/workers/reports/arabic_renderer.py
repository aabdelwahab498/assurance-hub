"""Arabic RTL and multi-format report renderer for VulnRevealer.

Generates:
- Standalone Arabic RTL HTML (`lang="ar" dir="rtl"`, zero external CDN dependencies)
- Markdown (Arabic / English)
- JSON
- SARIF 2.1.0
- Formula-injection-safe CSV (CWE-1236)
"""

from __future__ import annotations

import csv
import html
import io
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

_CSV_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")
_SEVERITY_AR = {
    "critical": "حرج",
    "high": "عالٍ",
    "medium": "متوسط",
    "low": "منخفض",
    "info": "معلوماتي",
}


def csv_safe(value: object) -> str:
    """Escape leading spreadsheet formula triggers (CWE-1236)."""
    text = str(value if value is not None else "")
    if text.startswith(_CSV_FORMULA_PREFIXES):
        return "'" + text
    return text


def render_html(
    result: dict[str, Any],
    *,
    title: str | None = None,
    language: str = "ar",
) -> str:
    is_ar = language.lower() != "en"
    direction = "rtl" if is_ar else "ltr"
    lang_attr = "ar" if is_ar else "en"
    now = datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC")
    report_title = title or (
        f"تقرير فحص الأمان VulnRevealer — {result.get('scanId', '')}"
        if is_ar
        else f"VulnRevealer Security Report — {result.get('scanId', '')}"
    )

    findings: list[dict[str, Any]] = list(result.get("findings") or [])
    counts: dict[str, int] = dict(result.get("severityCounts") or {})
    coverage: dict[str, Any] = dict(result.get("coverage") or {})
    reverification: dict[str, Any] | None = result.get("reverification")

    cards_html = "".join(
        [
            f'<div class="card"><span>{"حرجة" if is_ar else "Critical"}</span><strong class="sev-critical">{counts.get("critical", 0)}</strong></div>',
            f'<div class="card"><span>{"عالية" if is_ar else "High"}</span><strong class="sev-high">{counts.get("high", 0)}</strong></div>',
            f'<div class="card"><span>{"متوسطة" if is_ar else "Medium"}</span><strong class="sev-medium">{counts.get("medium", 0)}</strong></div>',
            f'<div class="card"><span>{"منخفضة" if is_ar else "Low"}</span><strong class="sev-low">{counts.get("low", 0) + counts.get("info", 0)}</strong></div>',
        ]
    )

    finding_blocks: list[str] = []
    for idx, f in enumerate(findings, start=1):
        sev = str(f.get("severity", "info")).lower()
        sev_label = _SEVERITY_AR.get(sev, sev) if is_ar else sev.upper()
        evidence = str(f.get("evidence_summary") or "")
        remediation = str(f.get("remediation_steps") or "")
        finding_blocks.append(
            f"""<article class="finding">
  <h3>VR-{idx:04d} — {html.escape(str(f.get("title", "")))}</h3>
  <p><span class="sev-{html.escape(sev)}">{html.escape(sev_label)}</span> · <code>{html.escape(str(f.get("rule_id", "")))}</code> · {html.escape(str(f.get("cwe") or "N/A"))} · <code>{html.escape(str(f.get("location", "")))}</code></p>
  <p>{html.escape(str(f.get("description", "")))}</p>
  {"<h4>" + ("الدليل (منقّح)" if is_ar else "Evidence (redacted)") + "</h4><pre>" + html.escape(evidence) + "</pre>" if evidence else ""}
  {"<h4>" + ("خطوات الإصلاح" if is_ar else "Remediation Steps") + "</h4><p>" + html.escape(remediation) + "</p>" if remediation else ""}
</article>"""
        )

    findings_section = (
        "\n".join(finding_blocks)
        if finding_blocks
        else (
            "<p>لم يتم رصد ثغرات ضمن النطاق المفحوص في هذه الجولة. راجع سجل التغطية أدناه للتحقق من الفحوصات المنفذة.</p>"
            if is_ar
            else "<p>No findings detected within the inspected scope. Review the coverage ledger below.</p>"
        )
    )

    reverify_html = ""
    if reverification:
        reverify_html = f"""<section class="panel">
  <h2>{"نتيجة إعادة الفحص بعد الإصلاح" if is_ar else "Post-Fix Re-Verification Result"}</h2>
  <p><strong>{"النتيجة" if is_ar else "Outcome"}:</strong> {html.escape(str(reverification.get("outcome", "")))}</p>
  <p><strong>{"قبل" if is_ar else "Before"}:</strong> {html.escape(str(reverification.get("before_summary", "")))}</p>
  <p><strong>{"بعد" if is_ar else "After"}:</strong> {html.escape(str(reverification.get("after_summary", "")))}</p>
</section>"""

    coverage_rows = "".join(
        f"<tr><td><code>{html.escape(str(e.get('check_id', '')))}</code></td><td>{html.escape(str(e.get('domain', '')))}</td><td>{html.escape(str(e.get('outcome', '')))}</td><td>{html.escape(str(e.get('detail', '')))}</td></tr>"
        for e in (coverage.get("entries") or [])
    )

    return f"""<!DOCTYPE html>
<html lang="{lang_attr}" dir="{direction}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{html.escape(report_title)}</title>
  <style>
    body {{ font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin: 24px auto; max-width: 980px; color: #0f172a; line-height: 1.7; background: #ffffff; }}
    header {{ border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 24px; }}
    .meta {{ color: #475569; font-size: 0.9rem; display: flex; flex-wrap: wrap; gap: 16px; }}
    .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 16px 0 24px; }}
    .card {{ border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #f8fafc; }}
    .card strong {{ display: block; font-size: 1.5rem; }}
    .panel, .finding {{ border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 14px; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
    th, td {{ border: 1px solid #cbd5e1; padding: 8px 10px; text-align: start; font-size: 0.9rem; }}
    th {{ background: #f1f5f9; }}
    .sev-critical {{ color: #991b1b; font-weight: 700; }}
    .sev-high {{ color: #b45309; font-weight: 700; }}
    .sev-medium {{ color: #1d4ed8; font-weight: 600; }}
    .sev-low, .sev-info {{ color: #334155; }}
    pre {{ background: #0f172a; color: #f8fafc; padding: 10px; border-radius: 6px; overflow-x: auto; direction: ltr; text-align: left; }}
  </style>
</head>
<body>
  <header>
    <h1>{html.escape(report_title)}</h1>
    <div class="meta">
      <span>{"المحرك" if is_ar else "Engine"}: <strong>VulnRevealer</strong> ({html.escape(str(result.get("engine", "")))})</span>
      <span>{"تاريخ التقرير" if is_ar else "Generated"}: {now}</span>
      <span>{"إجمالي النتائج" if is_ar else "Findings"}: {len(findings)}</span>
    </div>
  </header>
  <section>
    <h2>{"الملخص التنفيذي" if is_ar else "Executive Summary"}</h2>
    <div class="grid">{cards_html}</div>
  </section>
  {reverify_html}
  <section>
    <h2>{"تفاصيل الثغرات والنتائج" if is_ar else "Findings Details"}</h2>
    {findings_section}
  </section>
  <section>
    <h2>{"سجل التغطية (ما تم فحصه)" if is_ar else "Coverage Ledger"}</h2>
    <p>{"اكتمال التغطية" if is_ar else "Complete"}: <strong>{coverage.get("complete", False)}</strong> · {"الفحوصات المنفذة" if is_ar else "Executed"}: {coverage.get("executedChecks", 0)}/{coverage.get("totalChecks", 0)}</p>
    <table>
      <thead><tr><th>{"الفحص" if is_ar else "Check"}</th><th>{"المجال" if is_ar else "Domain"}</th><th>{"النتيجة" if is_ar else "Outcome"}</th><th>{"التفاصيل" if is_ar else "Detail"}</th></tr></thead>
      <tbody>{coverage_rows}</tbody>
    </table>
  </section>
</body>
</html>
"""


def render_markdown(
    result: dict[str, Any],
    *,
    title: str | None = None,
    language: str = "ar",
) -> str:
    is_ar = language.lower() != "en"
    report_title = title or (
        f"تقرير فحص الأمان VulnRevealer — {result.get('scanId', '')}"
        if is_ar
        else f"VulnRevealer Security Report — {result.get('scanId', '')}"
    )
    findings: list[dict[str, Any]] = list(result.get("findings") or [])
    lines = [
        f"# {report_title}",
        "",
        f"- **{'المحرك' if is_ar else 'Engine'}:** VulnRevealer (`{result.get('engine', '')}`)",
        f"- **{'الحالة' if is_ar else 'Status'}:** {result.get('status', '')}",
        f"- **{'إجمالي النتائج' if is_ar else 'Total Findings'}:** {len(findings)}",
        "",
        "## جدول النتائج" if is_ar else "## Findings Summary",
        "",
        "| المعرّف | العنوان | الخطورة | القاعدة | الموقع |"
        if is_ar
        else "| ID | Title | Severity | Rule | Location |",
        "|---|---|---|---|---|",
    ]
    for idx, f in enumerate(findings, start=1):
        sev = str(f.get("severity", "info")).lower()
        sev_label = _SEVERITY_AR.get(sev, sev) if is_ar else sev.upper()
        safe_title = str(f.get("title", "")).replace("|", "\\|")
        lines.append(
            f"| VR-{idx:04d} | {safe_title} | {sev_label} | `{f.get('rule_id', '')}` | `{f.get('location', '')}` |"
        )
    lines.append("")
    return "\n".join(lines)


def render_json(result: dict[str, Any], *, language: str = "ar") -> str:
    payload = {
        **result,
        "brand": "VulnRevealer",
        "language": "ar" if language.lower() != "en" else "en",
        "direction": "rtl" if language.lower() != "en" else "ltr",
    }
    return json.dumps(payload, ensure_ascii=False, indent=2)


def render_sarif(result: dict[str, Any]) -> str:
    findings: list[dict[str, Any]] = list(result.get("findings") or [])
    rules_by_id: dict[str, dict[str, Any]] = {}
    sarif_results: list[dict[str, Any]] = []

    for f in findings:
        rule_id = str(f.get("rule_id") or "VR-GENERIC")
        if rule_id not in rules_by_id:
            rules_by_id[rule_id] = {
                "id": rule_id,
                "name": str(f.get("category") or "Security"),
                "shortDescription": {"text": str(f.get("title") or rule_id)},
                "properties": {
                    "cwe": f.get("cwe"),
                    "owasp": f.get("owasp"),
                    "security-severity": f"{float(f.get('cvss_score') or 0.0):.1f}",
                },
            }

        sev = str(f.get("severity") or "info").lower()
        level = "error" if sev in {"critical", "high"} else "warning" if sev == "medium" else "note"
        sarif_results.append(
            {
                "ruleId": rule_id,
                "level": level,
                "message": {"text": str(f.get("description") or f.get("title") or rule_id)},
                "partialFingerprints": {
                    "vulnRevealerFingerprint/v1": str(f.get("fingerprint") or ""),
                },
                "locations": [
                    {
                        "physicalLocation": {
                            "artifactLocation": {"uri": str(f.get("file_path") or "SECURITY.md")},
                            "region": {"startLine": max(1, int(f.get("line_number") or 1))},
                        }
                    }
                ],
                "properties": {
                    "engine": "VulnRevealer",
                    "severity": sev,
                    "scanId": result.get("scanId"),
                },
            }
        )

    doc = {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "VulnRevealer",
                        "version": "1.0.0",
                        "rules": list(rules_by_id.values()),
                    }
                },
                "results": sarif_results,
            }
        ],
    }
    return json.dumps(doc, ensure_ascii=False, indent=2)


def render_csv(result: dict[str, Any]) -> str:
    findings: list[dict[str, Any]] = list(result.get("findings") or [])
    buf = io.StringIO()
    writer = csv.DictWriter(
        buf,
        fieldnames=["id", "title", "severity", "rule_id", "cwe", "owasp", "location", "fingerprint"],
        lineterminator="\n",
    )
    writer.writeheader()
    for idx, f in enumerate(findings, start=1):
        writer.writerow(
            {
                "id": csv_safe(f"VR-{idx:04d}"),
                "title": csv_safe(f.get("title", "")),
                "severity": csv_safe(str(f.get("severity", "")).upper()),
                "rule_id": csv_safe(f.get("rule_id", "")),
                "cwe": csv_safe(f.get("cwe", "")),
                "owasp": csv_safe(f.get("owasp", "")),
                "location": csv_safe(f.get("location", "")),
                "fingerprint": csv_safe(f.get("fingerprint", "")),
            }
        )
    return buf.getvalue()


def write_report_bundle(
    output_dir: Path,
    result: dict[str, Any],
    *,
    language: str = "ar",
    title: str | None = None,
) -> list[str]:
    """Write HTML (RTL), Markdown, JSON, SARIF 2.1.0, and safe CSV reports to disk."""
    output_dir.mkdir(parents=True, exist_ok=True)
    artifacts = {
        f"vulnrevealer-report-{language}.html": render_html(result, title=title, language=language),
        f"vulnrevealer-report-{language}.md": render_markdown(result, title=title, language=language),
        "vulnrevealer-findings.json": render_json(result, language=language),
        "vulnrevealer-findings.sarif": render_sarif(result),
        "vulnrevealer-findings.csv": render_csv(result),
    }
    paths: list[str] = []
    for name, content in artifacts.items():
        target = output_dir / name
        target.write_text(content, encoding="utf-8")
        paths.append(str(target))
    return paths
