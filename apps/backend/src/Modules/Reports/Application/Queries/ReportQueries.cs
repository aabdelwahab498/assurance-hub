using Asap.Application.Abstractions;
using Asap.Modules.Reports.Contracts;
using Asap.Shared.Results;

namespace Asap.Modules.Reports.Application.Queries;

public sealed record ListReportsQuery(
    Guid TenantId,
    string? Kind = null,
    string? Format = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 10) : IQuery<PaginatedReportsDto>;

public sealed record GetReportByIdQuery(Guid TenantId, Guid ReportId) : IQuery<SecurityReportDto>;

public sealed record DownloadReportQuery(Guid TenantId, Guid ReportId) : IQuery<DownloadedReportDto>;

internal sealed class ListReportsHandler(IReportStore reports)
    : IQueryHandler<ListReportsQuery, PaginatedReportsDto>
{
    public async Task<Result<PaginatedReportsDto>> HandleAsync(
        ListReportsQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var (items, total) = await reports
            .ListAsync(query.TenantId, query.Kind, query.Format, query.Search, page, pageSize, cancellationToken)
            .ConfigureAwait(false);

        return new PaginatedReportsDto(items.Select(r => r.ToDto()).ToList(), page, pageSize, total);
    }
}

internal sealed class GetReportByIdHandler(IReportStore reports)
    : IQueryHandler<GetReportByIdQuery, SecurityReportDto>
{
    public async Task<Result<SecurityReportDto>> HandleAsync(
        GetReportByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        var report = await reports.FindByIdAsync(query.TenantId, query.ReportId, cancellationToken).ConfigureAwait(false);
        return report is null
            ? Error.NotFound($"Report '{query.ReportId}' was not found.")
            : report.ToDto();
    }
}

internal sealed class DownloadReportHandler(IReportStore reports)
    : IQueryHandler<DownloadReportQuery, DownloadedReportDto>
{
    public async Task<Result<DownloadedReportDto>> HandleAsync(
        DownloadReportQuery query,
        CancellationToken cancellationToken = default)
    {
        var report = await reports.FindByIdAsync(query.TenantId, query.ReportId, cancellationToken).ConfigureAwait(false);
        if (report is null)
        {
            return Error.NotFound($"Report '{query.ReportId}' was not found.");
        }

        var ext = ReportContractMapper.FileExtensionFor(report.Format);
        var lang = report.Language == Domain.ReportLanguage.Ar ? "ar" : "en";
        var fileName = $"vulnrevealer-report-{lang}-{report.Id.ToString("N")[..8]}.{ext}";
        return new DownloadedReportDto(report.Id, fileName, report.ContentType, report.ContentBody);
    }
}
