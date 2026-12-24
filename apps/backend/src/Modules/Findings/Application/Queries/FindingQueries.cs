using Asap.Application.Abstractions;
using Asap.Modules.Findings.Contracts;
using Asap.Shared.Results;

namespace Asap.Modules.Findings.Application.Queries;

public sealed record ListFindingsQuery(
    Guid TenantId,
    Guid? ScanId = null,
    string? Severity = null,
    string? Status = null,
    string? Domain = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 25) : IQuery<PaginatedFindingsDto>;

public sealed record GetFindingByIdQuery(Guid TenantId, Guid FindingId) : IQuery<FindingDto>;

public sealed record GetFindingFacetsQuery(Guid TenantId, Guid? ScanId = null) : IQuery<FindingFacetsDto>;

public sealed record ListFindingVerificationsQuery(Guid TenantId, Guid FindingId) : IQuery<IReadOnlyList<FindingVerificationDto>>;

public sealed record ListFindingTimelineQuery(Guid TenantId, Guid FindingId) : IQuery<IReadOnlyList<FindingTimelineDto>>;

internal sealed class ListFindingsHandler(IFindingStore findings)
    : IQueryHandler<ListFindingsQuery, PaginatedFindingsDto>
{
    public async Task<Result<PaginatedFindingsDto>> HandleAsync(
        ListFindingsQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var (items, total) = await findings
            .ListAsync(query.TenantId, query.ScanId, query.Severity, query.Status, query.Domain, query.Search, page, pageSize, cancellationToken)
            .ConfigureAwait(false);

        return new PaginatedFindingsDto(items.Select(f => f.ToDto()).ToList(), page, pageSize, total);
    }
}

internal sealed class GetFindingByIdHandler(IFindingStore findings)
    : IQueryHandler<GetFindingByIdQuery, FindingDto>
{
    public async Task<Result<FindingDto>> HandleAsync(
        GetFindingByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        var finding = await findings.FindByIdAsync(query.TenantId, query.FindingId, cancellationToken).ConfigureAwait(false);
        return finding is null
            ? Error.NotFound($"Finding '{query.FindingId}' was not found.")
            : finding.ToDto();
    }
}

internal sealed class GetFindingFacetsHandler(IFindingStore findings)
    : IQueryHandler<GetFindingFacetsQuery, FindingFacetsDto>
{
    public async Task<Result<FindingFacetsDto>> HandleAsync(
        GetFindingFacetsQuery query,
        CancellationToken cancellationToken = default)
    {
        var all = await findings.ListAllForTenantAsync(query.TenantId, query.ScanId, cancellationToken).ConfigureAwait(false);

        var severities = all.GroupBy(f => f.Severity.ToString().ToLowerInvariant())
            .Select(g => new FacetCountDto(g.Key, g.Count()))
            .ToList();

        var domains = all.GroupBy(f => f.Domain)
            .Select(g => new FacetCountDto(g.Key, g.Count()))
            .ToList();

        var statuses = all.GroupBy(f => FindingContractMapper.ToWireStatus(f.Status))
            .Select(g => new FacetCountDto(g.Key, g.Count()))
            .ToList();

        return new FindingFacetsDto(severities, domains, statuses);
    }
}

internal sealed class ListFindingVerificationsHandler(IFindingStore findings)
    : IQueryHandler<ListFindingVerificationsQuery, IReadOnlyList<FindingVerificationDto>>
{
    public async Task<Result<IReadOnlyList<FindingVerificationDto>>> HandleAsync(
        ListFindingVerificationsQuery query,
        CancellationToken cancellationToken = default)
    {
        var items = await findings.ListVerificationsAsync(query.TenantId, query.FindingId, cancellationToken).ConfigureAwait(false);
        return items.Select(r => r.ToDto()).ToList();
    }
}

internal sealed class ListFindingTimelineHandler(IFindingStore findings)
    : IQueryHandler<ListFindingTimelineQuery, IReadOnlyList<FindingTimelineDto>>
{
    public async Task<Result<IReadOnlyList<FindingTimelineDto>>> HandleAsync(
        ListFindingTimelineQuery query,
        CancellationToken cancellationToken = default)
    {
        var items = await findings.ListTimelineAsync(query.TenantId, query.FindingId, cancellationToken).ConfigureAwait(false);
        return items.Select(i => i.ToDto()).ToList();
    }
}
