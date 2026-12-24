using Asap.Modules.Reports.Domain;

namespace Asap.Modules.Reports.Application;

public interface IReportStore
{
    Task<SecurityReport?> FindByIdAsync(Guid tenantId, Guid reportId, CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<SecurityReport> Items, int Total)> ListAsync(
        Guid tenantId,
        string? kind,
        string? format,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task AddAsync(SecurityReport report, CancellationToken cancellationToken = default);
}
