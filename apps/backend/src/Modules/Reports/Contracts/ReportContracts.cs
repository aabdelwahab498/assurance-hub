using Asap.Modules.Reports.Domain;

namespace Asap.Modules.Reports.Contracts;

public sealed record SecurityReportDto(
    Guid Id,
    Guid? ScanId,
    string Name,
    string Kind,
    string Engine,
    string Format,
    string Language,
    string Direction,
    string Status,
    string ContentType,
    long SizeBytes,
    string GeneratedBy,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record DownloadedReportDto(
    Guid Id,
    string FileName,
    string ContentType,
    string ContentBody);

public sealed record PaginatedReportsDto(IReadOnlyList<SecurityReportDto> Items, int Page, int PageSize, int Total);

public static class ReportContractMapper
{
    public static SecurityReportDto ToDto(this SecurityReport report) =>
        new(
            report.Id,
            report.ScanId,
            report.Name,
            report.Kind,
            report.Engine,
            report.Format.ToString().ToLowerInvariant(),
            report.Language == ReportLanguage.Ar ? "ar" : "en",
            report.Direction,
            report.Status.ToString().ToLowerInvariant(),
            report.ContentType,
            report.SizeBytes,
            report.GeneratedBy,
            report.CreatedAt,
            report.UpdatedAt);

    public static bool TryParseFormat(string? raw, out ReportFormat format)
    {
        var normalized = raw?.Trim().ToLowerInvariant();
        switch (normalized)
        {
            case "html": format = ReportFormat.Html; return true;
            case "markdown":
            case "md": format = ReportFormat.Markdown; return true;
            case "json": format = ReportFormat.Json; return true;
            case "sarif": format = ReportFormat.Sarif; return true;
            case "csv": format = ReportFormat.Csv; return true;
            case "pdf": format = ReportFormat.Pdf; return true;
            default: format = ReportFormat.Html; return false;
        }
    }

    public static ReportLanguage ParseLanguage(string? raw) =>
        string.Equals(raw?.Trim(), "en", StringComparison.OrdinalIgnoreCase)
            ? ReportLanguage.En
            : ReportLanguage.Ar;

    public static string FileExtensionFor(ReportFormat format) => format switch
    {
        ReportFormat.Html => "html",
        ReportFormat.Markdown => "md",
        ReportFormat.Json => "json",
        ReportFormat.Sarif => "sarif",
        ReportFormat.Csv => "csv",
        ReportFormat.Pdf => "pdf",
        _ => "txt",
    };

    public static string ContentTypeFor(ReportFormat format) => format switch
    {
        ReportFormat.Html => "text/html; charset=utf-8",
        ReportFormat.Markdown => "text/markdown; charset=utf-8",
        ReportFormat.Json => "application/json; charset=utf-8",
        ReportFormat.Sarif => "application/sarif+json; charset=utf-8",
        ReportFormat.Csv => "text/csv; charset=utf-8",
        ReportFormat.Pdf => "application/pdf",
        _ => "text/plain; charset=utf-8",
    };
}
