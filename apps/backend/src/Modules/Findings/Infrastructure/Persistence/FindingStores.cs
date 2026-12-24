using System.Collections.Concurrent;
using System.Reflection;
using Asap.Application.Abstractions;
using Asap.Modules.Findings.Application;
using Asap.Modules.Findings.Contracts;
using Asap.Modules.Findings.Domain;
using Microsoft.EntityFrameworkCore;

namespace Asap.Modules.Findings.Infrastructure.Persistence;

internal sealed class FindingsModelSource : IPersistenceModelSource
{
    public string ModuleName => "Findings";

    public Assembly ConfigurationAssembly => typeof(FindingsModelSource).Assembly;
}

internal sealed class EfFindingStore(DbContext context) : IFindingStore
{
    public Task<Finding?> FindByIdAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default) =>
        context.Set<Finding>().FirstOrDefaultAsync(f => f.TenantId == tenantId && f.Id == findingId, cancellationToken);

    public Task<Finding?> FindByFingerprintAsync(Guid tenantId, string fingerprint, CancellationToken cancellationToken = default) =>
        context.Set<Finding>().FirstOrDefaultAsync(f => f.TenantId == tenantId && f.Fingerprint == fingerprint, cancellationToken);

    public async Task<(IReadOnlyList<Finding> Items, int Total)> ListAsync(
        Guid tenantId,
        Guid? scanId,
        string? severity,
        string? status,
        string? domain,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = context.Set<Finding>().Where(f => f.TenantId == tenantId);
        if (scanId.HasValue)
        {
            query = query.Where(f => f.ScanId == scanId.Value);
        }

        if (!string.IsNullOrWhiteSpace(severity) && FindingContractMapper.TryParseSeverity(severity, out var parsedSeverity))
        {
            query = query.Where(f => f.Severity == parsedSeverity);
        }

        if (!string.IsNullOrWhiteSpace(status) && FindingContractMapper.TryParseStatus(status, out var parsedStatus))
        {
            query = query.Where(f => f.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(domain) && !string.Equals(domain, "all", StringComparison.OrdinalIgnoreCase))
        {
            var d = domain.Trim().ToLowerInvariant();
            query = query.Where(f => f.Domain == d);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(f => f.Title.Contains(term) || f.Location.Contains(term) || f.RuleId.Contains(term));
        }

        var total = await query.CountAsync(cancellationToken).ConfigureAwait(false);
        var items = await query
            .OrderBy(f => f.Severity)
            .ThenByDescending(f => f.LastSeenAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        return (items, total);
    }

    public async Task<IReadOnlyList<Finding>> ListAllForTenantAsync(Guid tenantId, Guid? scanId = null, CancellationToken cancellationToken = default)
    {
        var query = context.Set<Finding>().Where(f => f.TenantId == tenantId);
        if (scanId.HasValue)
        {
            query = query.Where(f => f.ScanId == scanId.Value);
        }

        return await query.OrderBy(f => f.Severity).ToListAsync(cancellationToken).ConfigureAwait(false);
    }

    public async Task AddAsync(Finding finding, CancellationToken cancellationToken = default) =>
        await context.Set<Finding>().AddAsync(finding, cancellationToken).ConfigureAwait(false);

    public Task UpdateAsync(Finding finding, CancellationToken cancellationToken = default)
    {
        context.Set<Finding>().Update(finding);
        return Task.CompletedTask;
    }

    public async Task AddVerificationAsync(FindingVerificationRecord record, CancellationToken cancellationToken = default) =>
        await context.Set<FindingVerificationRecord>().AddAsync(record, cancellationToken).ConfigureAwait(false);

    public async Task<IReadOnlyList<FindingVerificationRecord>> ListVerificationsAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default) =>
        await context.Set<FindingVerificationRecord>()
            .Where(r => r.TenantId == tenantId && r.FindingId == findingId)
            .OrderByDescending(r => r.VerifiedAt)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

    public async Task AddTimelineAsync(FindingTimelineItem item, CancellationToken cancellationToken = default) =>
        await context.Set<FindingTimelineItem>().AddAsync(item, cancellationToken).ConfigureAwait(false);

    public async Task<IReadOnlyList<FindingTimelineItem>> ListTimelineAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default) =>
        await context.Set<FindingTimelineItem>()
            .Where(t => t.TenantId == tenantId && t.FindingId == findingId)
            .OrderByDescending(t => t.OccurredAt)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);
}

internal sealed class InMemoryFindingStore : IFindingStore
{
    private readonly ConcurrentDictionary<Guid, Finding> _findings = new();
    private readonly ConcurrentBag<FindingVerificationRecord> _verifications = [];
    private readonly ConcurrentBag<FindingTimelineItem> _timeline = [];

    public Task<Finding?> FindByIdAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default)
    {
        _findings.TryGetValue(findingId, out var found);
        return Task.FromResult(found is not null && found.TenantId == tenantId ? found : null);
    }

    public Task<Finding?> FindByFingerprintAsync(Guid tenantId, string fingerprint, CancellationToken cancellationToken = default)
    {
        var found = _findings.Values.FirstOrDefault(f =>
            f.TenantId == tenantId && string.Equals(f.Fingerprint, fingerprint, StringComparison.OrdinalIgnoreCase));
        return Task.FromResult(found);
    }

    public Task<(IReadOnlyList<Finding> Items, int Total)> ListAsync(
        Guid tenantId,
        Guid? scanId,
        string? severity,
        string? status,
        string? domain,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        IEnumerable<Finding> query = _findings.Values.Where(f => f.TenantId == tenantId);
        if (scanId.HasValue)
        {
            query = query.Where(f => f.ScanId == scanId.Value);
        }

        if (!string.IsNullOrWhiteSpace(severity) && !string.Equals(severity, "all", StringComparison.OrdinalIgnoreCase) &&
            FindingContractMapper.TryParseSeverity(severity, out var parsedSeverity))
        {
            query = query.Where(f => f.Severity == parsedSeverity);
        }

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase) &&
            FindingContractMapper.TryParseStatus(status, out var parsedStatus))
        {
            query = query.Where(f => f.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(domain) && !string.Equals(domain, "all", StringComparison.OrdinalIgnoreCase))
        {
            var d = domain.Trim().ToLowerInvariant();
            query = query.Where(f => string.Equals(f.Domain, d, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(f =>
                f.Title.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                f.Location.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                f.RuleId.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                f.Key.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        var ordered = query.OrderBy(f => f.Severity).ThenByDescending(f => f.LastSeenAt).ToList();
        var items = ordered.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return Task.FromResult<(IReadOnlyList<Finding>, int)>((items, ordered.Count));
    }

    public Task<IReadOnlyList<Finding>> ListAllForTenantAsync(Guid tenantId, Guid? scanId = null, CancellationToken cancellationToken = default)
    {
        IEnumerable<Finding> query = _findings.Values.Where(f => f.TenantId == tenantId);
        if (scanId.HasValue)
        {
            query = query.Where(f => f.ScanId == scanId.Value);
        }

        IReadOnlyList<Finding> list = query.OrderBy(f => f.Severity).ToList();
        return Task.FromResult(list);
    }

    public Task AddAsync(Finding finding, CancellationToken cancellationToken = default)
    {
        _findings[finding.Id] = finding;
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Finding finding, CancellationToken cancellationToken = default)
    {
        _findings[finding.Id] = finding;
        return Task.CompletedTask;
    }

    public Task AddVerificationAsync(FindingVerificationRecord record, CancellationToken cancellationToken = default)
    {
        _verifications.Add(record);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<FindingVerificationRecord>> ListVerificationsAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default)
    {
        IReadOnlyList<FindingVerificationRecord> list = _verifications
            .Where(r => r.TenantId == tenantId && r.FindingId == findingId)
            .OrderByDescending(r => r.VerifiedAt)
            .ToList();
        return Task.FromResult(list);
    }

    public Task AddTimelineAsync(FindingTimelineItem item, CancellationToken cancellationToken = default)
    {
        _timeline.Add(item);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<FindingTimelineItem>> ListTimelineAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default)
    {
        IReadOnlyList<FindingTimelineItem> list = _timeline
            .Where(t => t.TenantId == tenantId && t.FindingId == findingId)
            .OrderByDescending(t => t.OccurredAt)
            .ToList();
        return Task.FromResult(list);
    }
}
