using System.Collections.Concurrent;
using System.Reflection;
using Asap.Application.Abstractions;
using Asap.Modules.Reports.Application;
using Asap.Modules.Reports.Contracts;
using Asap.Modules.Reports.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Asap.Modules.Reports.Infrastructure.Persistence;

internal sealed class ReportsModelSource : IPersistenceModelSource
{
    public string ModuleName => "Reports";

    public Assembly ConfigurationAssembly => typeof(ReportsModelSource).Assembly;
}

internal sealed class SecurityReportConfiguration : IEntityTypeConfiguration<SecurityReport>
{
    public void Configure(EntityTypeBuilder<SecurityReport> builder)
    {
        builder.ToTable("security_reports");
        builder.HasKey(r => r.Id);
        builder.Ignore(r => r.DomainEvents);

        builder.Property(r => r.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(r => r.ScanId).HasColumnName("scan_id");
        builder.Property(r => r.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(r => r.Kind).HasColumnName("kind").HasMaxLength(64).IsRequired();
        builder.Property(r => r.Engine).HasColumnName("engine").HasMaxLength(64).IsRequired();
        builder.Property(r => r.Format).HasColumnName("format").HasConversion<string>().HasMaxLength(32);
        builder.Property(r => r.Language).HasColumnName("language").HasConversion<string>().HasMaxLength(8);
        builder.Property(r => r.Direction).HasColumnName("direction").HasMaxLength(8);
        builder.Property(r => r.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(32);
        builder.Property(r => r.ContentType).HasColumnName("content_type").HasMaxLength(128);
        builder.Property(r => r.ContentBody).HasColumnName("content_body");
        builder.Property(r => r.SizeBytes).HasColumnName("size_bytes");
        builder.Property(r => r.GeneratedBy).HasColumnName("generated_by").HasMaxLength(160);
        builder.Property(r => r.CreatedAt).HasColumnName("created_at");
        builder.Property(r => r.CreatedBy).HasColumnName("created_by").HasMaxLength(160);
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at");
        builder.Property(r => r.UpdatedBy).HasColumnName("updated_by").HasMaxLength(160);

        builder.HasIndex(r => new { r.TenantId, r.CreatedAt });
    }
}

internal sealed class EfReportStore(DbContext context) : IReportStore
{
    public Task<SecurityReport?> FindByIdAsync(Guid tenantId, Guid reportId, CancellationToken cancellationToken = default) =>
        context.Set<SecurityReport>()
            .FirstOrDefaultAsync(r => r.TenantId == tenantId && r.Id == reportId, cancellationToken);

    public async Task<(IReadOnlyList<SecurityReport> Items, int Total)> ListAsync(
        Guid tenantId,
        string? kind,
        string? format,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = context.Set<SecurityReport>().Where(r => r.TenantId == tenantId);
        if (!string.IsNullOrWhiteSpace(kind) && !string.Equals(kind, "all", StringComparison.OrdinalIgnoreCase))
        {
            var k = kind.Trim().ToLowerInvariant();
            query = query.Where(r => r.Kind == k);
        }

        if (!string.IsNullOrWhiteSpace(format) && !string.Equals(format, "all", StringComparison.OrdinalIgnoreCase) &&
            ReportContractMapper.TryParseFormat(format, out var parsedFormat))
        {
            query = query.Where(r => r.Format == parsedFormat);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(r => r.Name.Contains(term) || r.GeneratedBy.Contains(term));
        }

        var total = await query.CountAsync(cancellationToken).ConfigureAwait(false);
        var items = await query
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        return (items, total);
    }

    public async Task AddAsync(SecurityReport report, CancellationToken cancellationToken = default) =>
        await context.Set<SecurityReport>().AddAsync(report, cancellationToken).ConfigureAwait(false);
}

internal sealed class InMemoryReportStore : IReportStore
{
    private readonly ConcurrentDictionary<Guid, SecurityReport> _reports = new();

    public Task<SecurityReport?> FindByIdAsync(Guid tenantId, Guid reportId, CancellationToken cancellationToken = default)
    {
        _reports.TryGetValue(reportId, out var found);
        return Task.FromResult(found is not null && found.TenantId == tenantId ? found : null);
    }

    public Task<(IReadOnlyList<SecurityReport> Items, int Total)> ListAsync(
        Guid tenantId,
        string? kind,
        string? format,
        string? search,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        IEnumerable<SecurityReport> query = _reports.Values.Where(r => r.TenantId == tenantId);
        if (!string.IsNullOrWhiteSpace(kind) && !string.Equals(kind, "all", StringComparison.OrdinalIgnoreCase))
        {
            var k = kind.Trim().ToLowerInvariant();
            query = query.Where(r => string.Equals(r.Kind, k, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(format) && !string.Equals(format, "all", StringComparison.OrdinalIgnoreCase) &&
            ReportContractMapper.TryParseFormat(format, out var parsedFormat))
        {
            query = query.Where(r => r.Format == parsedFormat);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(r =>
                r.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.GeneratedBy.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        var ordered = query.OrderByDescending(r => r.CreatedAt).ToList();
        var items = ordered.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return Task.FromResult<(IReadOnlyList<SecurityReport>, int)>((items, ordered.Count));
    }

    public Task AddAsync(SecurityReport report, CancellationToken cancellationToken = default)
    {
        _reports[report.Id] = report;
        return Task.CompletedTask;
    }
}
