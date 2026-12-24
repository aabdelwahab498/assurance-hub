using Asap.Application.Abstractions;
using Asap.Modules.Security.Contracts;
using Asap.Modules.Security.Domain;
using Asap.Shared.Results;

namespace Asap.Modules.Security.Application.Queries;

public sealed record ListSecurityScansQuery(
    Guid TenantId,
    string? Status = null,
    string? Profile = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 10) : IQuery<PaginatedDto<SecurityScanDto>>;

public sealed record GetSecurityScanByIdQuery(Guid TenantId, Guid ScanId) : IQuery<SecurityScanDto>;

public sealed record ListSecurityScanQueueQuery(Guid TenantId) : IQuery<IReadOnlyList<SecurityScanDto>>;

public sealed record ListScanProfilesQuery : IQuery<IReadOnlyList<ScanProfileDto>>;

internal sealed class ListSecurityScansHandler(ISecurityScanStore scans)
    : IQueryHandler<ListSecurityScansQuery, PaginatedDto<SecurityScanDto>>
{
    public async Task<Result<PaginatedDto<SecurityScanDto>>> HandleAsync(
        ListSecurityScansQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var (items, total) = await scans
            .ListAsync(query.TenantId, query.Status, query.Profile, query.Search, page, pageSize, cancellationToken)
            .ConfigureAwait(false);

        return new PaginatedDto<SecurityScanDto>(
            items.Select(s => s.ToDto()).ToList(),
            page,
            pageSize,
            total);
    }
}

internal sealed class GetSecurityScanByIdHandler(ISecurityScanStore scans)
    : IQueryHandler<GetSecurityScanByIdQuery, SecurityScanDto>
{
    public async Task<Result<SecurityScanDto>> HandleAsync(
        GetSecurityScanByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        var scan = await scans.FindByIdAsync(query.TenantId, query.ScanId, cancellationToken).ConfigureAwait(false);
        return scan is null
            ? Error.NotFound($"Security scan '{query.ScanId}' was not found.")
            : scan.ToDto();
    }
}

internal sealed class ListSecurityScanQueueHandler(ISecurityScanStore scans)
    : IQueryHandler<ListSecurityScanQueueQuery, IReadOnlyList<SecurityScanDto>>
{
    public async Task<Result<IReadOnlyList<SecurityScanDto>>> HandleAsync(
        ListSecurityScanQueueQuery query,
        CancellationToken cancellationToken = default)
    {
        var active = await scans.ListQueueAsync(query.TenantId, cancellationToken).ConfigureAwait(false);
        return active.Select(s => s.ToDto()).ToList();
    }
}

internal sealed class ListScanProfilesHandler : IQueryHandler<ListScanProfilesQuery, IReadOnlyList<ScanProfileDto>>
{
    private static readonly IReadOnlyList<ScanProfileDto> Profiles =
    [
        new(
            "vr-static-quick",
            "VulnRevealer Static Code Audit",
            "100% local deterministic checks for secrets, insecure patterns, configuration drift, and dependency manifests.",
            "quick",
            SecurityScan.DefaultEngine,
            ["secrets", "configuration", "dependency", "web"],
            15,
            2,
            false,
            true),
        new(
            "vr-passive-web",
            "VulnRevealer Passive Web & API Assessment",
            "Non-intrusive passive checks for HTTP security headers, TLS/cookie flags, CORS exposure, and OpenAPI schema hygiene.",
            "full",
            SecurityScan.DefaultEngine,
            ["web", "api", "configuration", "authentication"],
            20,
            2,
            false,
            true),
        new(
            "vr-hybrid-safe",
            "VulnRevealer Hybrid Safe Baseline",
            "Combines local code inspection with authorized passive web/API verification and Arabic RTL reporting.",
            "full",
            SecurityScan.DefaultEngine,
            ["web", "api", "secrets", "configuration", "dependency"],
            30,
            2,
            false,
            true),
        new(
            "vr-reverify",
            "VulnRevealer Post-Fix Re-Verification",
            "Targeted re-scan linked to a baseline finding to confirm remediation closure with before/after evidence.",
            "custom",
            SecurityScan.DefaultEngine,
            ["web", "api", "secrets", "configuration"],
            10,
            1,
            false,
            true),
    ];

    public Task<Result<IReadOnlyList<ScanProfileDto>>> HandleAsync(
        ListScanProfilesQuery query,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(Result<IReadOnlyList<ScanProfileDto>>.Success(Profiles));
}
