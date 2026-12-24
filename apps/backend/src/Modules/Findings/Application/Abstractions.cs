using Asap.Modules.Findings.Domain;

namespace Asap.Modules.Findings.Application;

public interface IFindingStore
{
    Task<Finding?> FindByIdAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default);

    Task<Finding?> FindByFingerprintAsync(Guid tenantId, string fingerprint, CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<Finding> Items, int Total)> ListAsync(
        Guid tenantId,
        Guid? scanId,
        string? severity,
        string? status,
        string? domain,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Finding>> ListAllForTenantAsync(Guid tenantId, Guid? scanId = null, CancellationToken cancellationToken = default);

    Task AddAsync(Finding finding, CancellationToken cancellationToken = default);

    Task UpdateAsync(Finding finding, CancellationToken cancellationToken = default);

    Task AddVerificationAsync(FindingVerificationRecord record, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<FindingVerificationRecord>> ListVerificationsAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default);

    Task AddTimelineAsync(FindingTimelineItem item, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<FindingTimelineItem>> ListTimelineAsync(Guid tenantId, Guid findingId, CancellationToken cancellationToken = default);
}
