using System.Collections.Concurrent;
using System.Reflection;
using Asap.Application.Abstractions;
using Asap.Modules.Security.Application;
using Asap.Modules.Security.Domain;
using Microsoft.EntityFrameworkCore;

namespace Asap.Modules.Security.Infrastructure.Persistence;

internal sealed class SecurityModelSource : IPersistenceModelSource
{
    public string ModuleName => "Security";

    public Assembly ConfigurationAssembly => typeof(SecurityModelSource).Assembly;
}

internal sealed class EfSecurityScanStore(DbContext context) : ISecurityScanStore
{
    public Task<SecurityScan?> FindByIdAsync(Guid tenantId, Guid scanId, CancellationToken cancellationToken = default) =>
        context.Set<SecurityScan>()
            .FirstOrDefaultAsync(scan => scan.TenantId == tenantId && scan.Id == scanId, cancellationToken);

    public async Task<(IReadOnlyList<SecurityScan> Items, int Total)> ListAsync(
        Guid tenantId,
        string? status,
        string? profile,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = context.Set<SecurityScan>().Where(scan => scan.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<SecurityScanStatus>(status, true, out var parsedStatus))
        {
            query = query.Where(scan => scan.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(profile) && Enum.TryParse<ScanProfileKind>(profile, true, out var parsedProfile))
        {
            query = query.Where(scan => scan.Profile == parsedProfile);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(scan => scan.Name.Contains(term) || scan.CurrentPhase.Contains(term));
        }

        var total = await query.CountAsync(cancellationToken).ConfigureAwait(false);
        var items = await query
            .OrderByDescending(scan => scan.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        return (items, total);
    }

    public async Task<IReadOnlyList<SecurityScan>> ListQueueAsync(Guid tenantId, CancellationToken cancellationToken = default) =>
        await context.Set<SecurityScan>()
            .Where(scan => scan.TenantId == tenantId &&
                           (scan.Status == SecurityScanStatus.Queued ||
                            scan.Status == SecurityScanStatus.Starting ||
                            scan.Status == SecurityScanStatus.Running))
            .OrderByDescending(scan => scan.CreatedAt)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

    public async Task AddAsync(SecurityScan scan, CancellationToken cancellationToken = default) =>
        await context.Set<SecurityScan>().AddAsync(scan, cancellationToken).ConfigureAwait(false);

    public Task UpdateAsync(SecurityScan scan, CancellationToken cancellationToken = default)
    {
        context.Set<SecurityScan>().Update(scan);
        return Task.CompletedTask;
    }
}

/// <summary>
/// Thread-safe in-memory store used when <c>Asap:Database:Enabled</c> is false (local dev and integration tests).
/// </summary>
internal sealed class InMemorySecurityScanStore : ISecurityScanStore
{
    private readonly ConcurrentDictionary<Guid, SecurityScan> _scans = new();

    public Task<SecurityScan?> FindByIdAsync(Guid tenantId, Guid scanId, CancellationToken cancellationToken = default)
    {
        _scans.TryGetValue(scanId, out var found);
        return Task.FromResult(found is not null && found.TenantId == tenantId ? found : null);
    }

    public Task<(IReadOnlyList<SecurityScan> Items, int Total)> ListAsync(
        Guid tenantId,
        string? status,
        string? profile,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        IEnumerable<SecurityScan> query = _scans.Values.Where(s => s.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<SecurityScanStatus>(status, true, out var parsedStatus))
        {
            query = query.Where(s => s.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(profile) && !string.Equals(profile, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<ScanProfileKind>(profile, true, out var parsedProfile))
        {
            query = query.Where(s => s.Profile == parsedProfile);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(s =>
                s.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                s.CurrentPhase.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                s.TriggeredBy.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        var ordered = query.OrderByDescending(s => s.CreatedAt).ToList();
        var items = ordered.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return Task.FromResult<(IReadOnlyList<SecurityScan>, int)>((items, ordered.Count));
    }

    public Task<IReadOnlyList<SecurityScan>> ListQueueAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        IReadOnlyList<SecurityScan> items = _scans.Values
            .Where(s => s.TenantId == tenantId &&
                        s.Status is SecurityScanStatus.Queued or SecurityScanStatus.Starting or SecurityScanStatus.Running)
            .OrderByDescending(s => s.CreatedAt)
            .ToList();
        return Task.FromResult(items);
    }

    public Task AddAsync(SecurityScan scan, CancellationToken cancellationToken = default)
    {
        _scans[scan.Id] = scan;
        return Task.CompletedTask;
    }

    public Task UpdateAsync(SecurityScan scan, CancellationToken cancellationToken = default)
    {
        _scans[scan.Id] = scan;
        return Task.CompletedTask;
    }
}
