using System.Net;
using System.Text;
using System.Text.Json;
using Asap.Modules.Findings.Domain;
using Asap.Modules.Reports.Domain;
using SecurityScan = Asap.Modules.Security.Domain.SecurityScan;

namespace Asap.Modules.Reports.Application;

/// <summary>
/// Deterministic Arabic RTL / English report composer for VulnRevealer.
/// Produces standalone HTML (RTL, zero external CDN dependencies), Markdown, JSON, SARIF 2.1.0,
/// and formula-injection-safe CSV (CWE-1236).
/// </summary>
public static class VulnRevealerReportComposer
{
    private static readonly JsonSerializerOptions PrettyJson = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
    };

    private static readonly char[] CsvFormulaTriggers = ['=', '+', '-', '@', '\t', '\r'];

    public static string Compose(
        string title,
        SecurityScan? scan,
        IReadOnlyList<Finding> findings,
        ReportFormat format,
        ReportLanguage language,
        DateTimeOffset generatedAt) =>
        format switch
        {
            ReportFormat.Html => RenderHtml(title, scan, findings, language, generatedAt),
            ReportFormat.Markdown => RenderMarkdown(title, scan, findings, language, generatedAt),
            ReportFormat.Json => RenderJson(title, scan, findings, language, generatedAt),
            ReportFormat.Sarif => RenderSarif(scan, findings),
            ReportFormat.Csv => RenderCsv(findings),
            _ => RenderHtml(title, scan, findings, language, generatedAt),
        };

    public static string CsvSafe(string? value)
    {
        var text = value ?? string.Empty;
        if (text.Length > 0 && CsvFormulaTriggers.Contains(text[0]))
        {
            text = "'" + text;
        }

        return $"\"{text.Replace("\"", "\"\"", StringComparison.Ordinal)}\"";
    }

    private static string RenderHtml(
        string title,
        SecurityScan? scan,
        IReadOnlyList<Finding> findings,
        ReportLanguage language,
        DateTimeOffset generatedAt)
    {
        var isAr = language == ReportLanguage.Ar;
        var dir = isAr ? "rtl" : "ltr";
        var langAttr = isAr ? "ar" : "en";
        var sb = new StringBuilder();

        sb.AppendLine("<!DOCTYPE html>");
        sb.AppendLine($"<html lang=\"{langAttr}\" dir=\"{dir}\">");
        sb.AppendLine("<head>");
        sb.AppendLine("  <meta charset=\"utf-8\" />");
        sb.AppendLine("  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />");
        sb.AppendLine($"  <title>{Escape(title)}</title>");
        sb.AppendLine("  <style>");
        sb.AppendLine("    body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin: 24px auto; max-width: 980px; color: #0f172a; line-height: 1.65; background: #ffffff; }");
        sb.AppendLine("    header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }");
        sb.AppendLine("    .meta { color: #475569; font-size: 0.9rem; display: flex; flex-wrap: wrap; gap: 16px; }");
        sb.AppendLine("    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 16px 0 24px; }");
        sb.AppendLine("    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #f8fafc; }");
        sb.AppendLine("    .card strong { display: block; font-size: 1.5rem; }");
        sb.AppendLine("    table { width: 100%; border-collapse: collapse; margin-top: 12px; }");
        sb.AppendLine("    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: start; font-size: 0.9rem; }");
        sb.AppendLine("    th { background: #f1f5f9; }");
        sb.AppendLine("    .sev-critical { color: #991b1b; font-weight: 700; }");
        sb.AppendLine("    .sev-high { color: #b45309; font-weight: 700; }");
        sb.AppendLine("    .sev-medium { color: #1d4ed8; font-weight: 600; }");
        sb.AppendLine("    .sev-low, .sev-info { color: #334155; }");
        sb.AppendLine("    .finding { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin-bottom: 14px; }");
        sb.AppendLine("    pre { background: #0f172a; color: #f8fafc; padding: 10px; border-radius: 6px; overflow-x: auto; direction: ltr; text-align: left; }");
        sb.AppendLine("  </style>");
        sb.AppendLine("</head>");
        sb.AppendLine("<body>");
        sb.AppendLine("  <header>");
        sb.AppendLine($"    <h1>{Escape(title)}</h1>");
        sb.AppendLine("    <div class=\"meta\">");
        sb.AppendLine(isAr
            ? $"      <span>المحرك: <strong>VulnRevealer</strong></span><span>تاريخ الإنشاء: {generatedAt:yyyy-MM-dd HH:mm} UTC</span><span>إجمالي النتائج: {findings.Count}</span>"
            : $"      <span>Engine: <strong>VulnRevealer</strong></span><span>Generated: {generatedAt:yyyy-MM-dd HH:mm} UTC</span><span>Total findings: {findings.Count}</span>");
        if (scan is not null)
        {
            sb.AppendLine(isAr
                ? $"      <span>الفحص: {Escape(scan.Name)}</span><span>الوضع: {Escape(scan.ExecutionMode.ToString())}</span>"
                : $"      <span>Scan: {Escape(scan.Name)}</span><span>Mode: {Escape(scan.ExecutionMode.ToString())}</span>");
        }

        sb.AppendLine("    </div>");
        sb.AppendLine("  </header>");

        var critical = findings.Count(f => f.Severity == FindingSeverity.Critical);
        var high = findings.Count(f => f.Severity == FindingSeverity.High);
        var medium = findings.Count(f => f.Severity == FindingSeverity.Medium);
        var low = findings.Count(f => f.Severity is FindingSeverity.Low or FindingSeverity.Info);

        sb.AppendLine("  <section>");
        sb.AppendLine(isAr ? "    <h2>الملخص التنفيذي</h2>" : "    <h2>Executive Summary</h2>");
        sb.AppendLine("    <div class=\"grid\">");
        sb.AppendLine($"      <div class=\"card\"><span>{(isAr ? "حرجة" : "Critical")}</span><strong class=\"sev-critical\">{critical}</strong></div>");
        sb.AppendLine($"      <div class=\"card\"><span>{(isAr ? "عالية" : "High")}</span><strong class=\"sev-high\">{high}</strong></div>");
        sb.AppendLine($"      <div class=\"card\"><span>{(isAr ? "متوسطة" : "Medium")}</span><strong class=\"sev-medium\">{medium}</strong></div>");
        sb.AppendLine($"      <div class=\"card\"><span>{(isAr ? "منخفضة / معلوماتية" : "Low / Info")}</span><strong class=\"sev-low\">{low}</strong></div>");
        sb.AppendLine("    </div>");
        sb.AppendLine("  </section>");

        sb.AppendLine("  <section>");
        sb.AppendLine(isAr ? "    <h2>تفاصيل الثغرات والنتائج</h2>" : "    <h2>Findings Details</h2>");
        if (findings.Count == 0)
        {
            sb.AppendLine(isAr
                ? "    <p>لم يتم رصد ثغرات ضمن النطاق المفحوص في هذه الجولة. راجع سجل التغطية للتأكد من الفحوصات المنفذة.</p>"
                : "    <p>No findings were recorded for the inspected scope in this run. Review coverage metadata to confirm executed checks.</p>");
        }
        else
        {
            foreach (var finding in findings)
            {
                var sevKey = finding.Severity.ToString().ToLowerInvariant();
                sb.AppendLine("    <article class=\"finding\">");
                sb.AppendLine($"      <h3>{Escape(finding.Key)} — {Escape(finding.Title)}</h3>");
                sb.AppendLine($"      <p><span class=\"sev-{sevKey}\">{Escape(SeverityLabel(finding.Severity, isAr))}</span> · {Escape(finding.RuleId)} · {Escape(finding.Cwe ?? "N/A")} · {Escape(finding.Location)}</p>");
                sb.AppendLine($"      <p>{Escape(finding.Description)}</p>");
                if (!string.IsNullOrWhiteSpace(finding.EvidenceSummary))
                {
                    sb.AppendLine($"      <h4>{(isAr ? "الدليل (منقّح)" : "Evidence (redacted)")}</h4>");
                    sb.AppendLine($"      <pre>{Escape(finding.EvidenceSummary)}</pre>");
                }

                if (!string.IsNullOrWhiteSpace(finding.RemediationSteps))
                {
                    sb.AppendLine($"      <h4>{(isAr ? "خطوات الإصلاح الموصى بها" : "Recommended Remediation")}</h4>");
                    sb.AppendLine($"      <p>{Escape(finding.RemediationSteps)}</p>");
                }

                sb.AppendLine($"      <p><strong>{(isAr ? "حالة التحقق بعد الإصلاح" : "Post-fix verification")}:</strong> {Escape(finding.VerificationState.ToString())}</p>");
                sb.AppendLine("    </article>");
            }
        }

        sb.AppendLine("  </section>");
        sb.AppendLine("</body>");
        sb.AppendLine("</html>");
        return sb.ToString();
    }

    private static string RenderMarkdown(
        string title,
        SecurityScan? scan,
        IReadOnlyList<Finding> findings,
        ReportLanguage language,
        DateTimeOffset generatedAt)
    {
        var isAr = language == ReportLanguage.Ar;
        var sb = new StringBuilder();
        sb.AppendLine($"# {title}");
        sb.AppendLine();
        sb.AppendLine(isAr
            ? $"- **المحرك:** VulnRevealer\n- **تاريخ الإنشاء:** {generatedAt:yyyy-MM-dd HH:mm} UTC\n- **إجمالي النتائج:** {findings.Count}"
            : $"- **Engine:** VulnRevealer\n- **Generated:** {generatedAt:yyyy-MM-dd HH:mm} UTC\n- **Total findings:** {findings.Count}");
        if (scan is not null)
        {
            sb.AppendLine(isAr ? $"- **الفحص:** {scan.Name}" : $"- **Scan:** {scan.Name}");
        }

        sb.AppendLine();
        sb.AppendLine(isAr ? "## جدول النتائج" : "## Findings Summary");
        sb.AppendLine();
        sb.AppendLine(isAr
            ? "| المعرّف | العنوان | الخطورة | القاعدة | الموقع | حالة التحقق |"
            : "| Key | Title | Severity | Rule | Location | Verification |");
        sb.AppendLine("|---|---|---|---|---|---|");
        foreach (var f in findings)
        {
            sb.AppendLine($"| {f.Key} | {f.Title.Replace("|", "\\|", StringComparison.Ordinal)} | {SeverityLabel(f.Severity, isAr)} | `{f.RuleId}` | `{f.Location}` | {f.VerificationState} |");
        }

        sb.AppendLine();
        foreach (var f in findings)
        {
            sb.AppendLine($"### {f.Key}: {f.Title}");
            sb.AppendLine();
            sb.AppendLine(f.Description);
            if (!string.IsNullOrWhiteSpace(f.RemediationSteps))
            {
                sb.AppendLine();
                sb.AppendLine(isAr ? "**الإصلاح الموصى به:**" : "**Remediation:**");
                sb.AppendLine(f.RemediationSteps);
            }

            sb.AppendLine();
        }

        return sb.ToString();
    }

    private static string RenderJson(
        string title,
        SecurityScan? scan,
        IReadOnlyList<Finding> findings,
        ReportLanguage language,
        DateTimeOffset generatedAt)
    {
        var payload = new
        {
            title,
            engine = "VulnRevealer",
            language = language == ReportLanguage.Ar ? "ar" : "en",
            direction = language == ReportLanguage.Ar ? "rtl" : "ltr",
            generatedAt,
            scan = scan is null
                ? null
                : new
                {
                    scan.Id,
                    scan.Name,
                    scan.Engine,
                    mode = scan.ExecutionMode.ToString(),
                    status = scan.Status.ToString(),
                },
            summary = new
            {
                total = findings.Count,
                critical = findings.Count(f => f.Severity == FindingSeverity.Critical),
                high = findings.Count(f => f.Severity == FindingSeverity.High),
                medium = findings.Count(f => f.Severity == FindingSeverity.Medium),
                low = findings.Count(f => f.Severity == FindingSeverity.Low),
                info = findings.Count(f => f.Severity == FindingSeverity.Info),
            },
            findings = findings.Select(f => new
            {
                f.Key,
                f.Title,
                severity = f.Severity.ToString().ToLowerInvariant(),
                status = f.Status.ToString().ToLowerInvariant(),
                f.RuleId,
                f.Cwe,
                f.Owasp,
                f.CvssScore,
                f.Fingerprint,
                f.Location,
                f.EvidenceSummary,
                f.RemediationSteps,
                verificationState = f.VerificationState.ToString().ToLowerInvariant(),
            }),
        };

        return JsonSerializer.Serialize(payload, PrettyJson);
    }

    private static string RenderSarif(SecurityScan? scan, IReadOnlyList<Finding> findings)
    {
        var rules = findings
            .GroupBy(f => f.RuleId)
            .Select(g =>
            {
                var first = g.First();
                return new
                {
                    id = first.RuleId,
                    name = first.Category,
                    shortDescription = new { text = first.Title },
                    properties = new
                    {
                        cwe = first.Cwe,
                        owasp = first.Owasp,
                        securitySeverity = first.CvssScore.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture),
                    },
                };
            })
            .ToList();

        var results = findings.Select(f => new
        {
            ruleId = f.RuleId,
            level = f.Severity is FindingSeverity.Critical or FindingSeverity.High
                ? "error"
                : f.Severity == FindingSeverity.Medium ? "warning" : "note",
            message = new { text = f.Description.Length > 0 ? f.Description : f.Title },
            partialFingerprints = new Dictionary<string, string>
            {
                ["vulnRevealerFingerprint/v1"] = f.Fingerprint,
            },
            locations = new[]
            {
                new
                {
                    physicalLocation = new
                    {
                        artifactLocation = new { uri = f.FilePath ?? "SECURITY.md" },
                        region = new { startLine = Math.Max(1, f.LineNumber ?? 1) },
                    },
                },
            },
            properties = new
            {
                engine = "VulnRevealer",
                severity = f.Severity.ToString().ToLowerInvariant(),
                verificationState = f.VerificationState.ToString().ToLowerInvariant(),
                scanId = scan?.Id.ToString(),
            },
        }).ToList();

        var sarif = new Dictionary<string, object?>
        {
            ["$schema"] = "https://json.schemastore.org/sarif-2.1.0.json",
            ["version"] = "2.1.0",
            ["runs"] = new[]
            {
                new
                {
                    tool = new
                    {
                        driver = new
                        {
                            name = "VulnRevealer",
                            version = "1.0.0",
                            rules,
                        },
                    },
                    results,
                },
            },
        };

        return JsonSerializer.Serialize(sarif, PrettyJson);
    }

    private static string RenderCsv(IReadOnlyList<Finding> findings)
    {
        var sb = new StringBuilder();
        sb.AppendLine("key,title,severity,status,rule_id,cwe,owasp,location,verification_state,fingerprint");
        foreach (var f in findings)
        {
            sb.AppendLine(string.Join(',',
                CsvSafe(f.Key),
                CsvSafe(f.Title),
                CsvSafe(f.Severity.ToString().ToLowerInvariant()),
                CsvSafe(f.Status.ToString().ToLowerInvariant()),
                CsvSafe(f.RuleId),
                CsvSafe(f.Cwe),
                CsvSafe(f.Owasp),
                CsvSafe(f.Location),
                CsvSafe(f.VerificationState.ToString().ToLowerInvariant()),
                CsvSafe(f.Fingerprint)));
        }

        return sb.ToString();
    }

    private static string SeverityLabel(FindingSeverity severity, bool isAr) =>
        isAr
            ? severity switch
            {
                FindingSeverity.Critical => "حرج",
                FindingSeverity.High => "عالٍ",
                FindingSeverity.Medium => "متوسط",
                FindingSeverity.Low => "منخفض",
                _ => "معلوماتي",
            }
            : severity.ToString().ToUpperInvariant();

    private static string Escape(string? value) => WebUtility.HtmlEncode(value ?? string.Empty);
}
