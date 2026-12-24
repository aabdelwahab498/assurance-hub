using Asap.Modules.Security.Domain;

namespace Asap.Modules.Security.Application;

/// <summary>Persistence port for SecurityScan aggregates (aggregate-specific store, not generic repository).</summary>
public interface ISecurityScanStore
{
    Task<SecurityScan?> FindByIdAsync(Guid tenantId, Guid scanId, CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<SecurityScan> Items, int Total)> ListAsync(
        Guid tenantId,
        string? status,
        string? profile,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<SecurityScan>> ListQueueAsync(Guid tenantId, CancellationToken cancellationToken = default);

    Task AddAsync(SecurityScan scan, CancellationToken cancellationToken = default);

    Task UpdateAsync(SecurityScan scan, CancellationToken cancellationToken = default);
}
