using Asap.Modules.Security.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Asap.Modules.Security.Infrastructure.Persistence;

internal sealed class SecurityScanConfiguration : IEntityTypeConfiguration<SecurityScan>
{
    public void Configure(EntityTypeBuilder<SecurityScan> builder)
    {
        builder.ToTable("security_scans");
        builder.HasKey(scan => scan.Id);
        builder.Ignore(scan => scan.DomainEvents);

        builder.Property(scan => scan.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(scan => scan.Name).HasColumnName("name").HasMaxLength(160).IsRequired();
        builder.Property(scan => scan.Engine).HasColumnName("engine").HasMaxLength(64).IsRequired();
        builder.Property(scan => scan.Profile).HasColumnName("profile").HasConversion<string>().HasMaxLength(32);
        builder.Property(scan => scan.ExecutionMode).HasColumnName("execution_mode").HasConversion<string>().HasMaxLength(32);
        builder.Property(scan => scan.IsolationMode).HasColumnName("isolation_mode").HasConversion<string>().HasMaxLength(32);
        builder.Property(scan => scan.ReportLanguage).HasColumnName("report_language").HasConversion<string>().HasMaxLength(8);
        builder.Property(scan => scan.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(32);
        builder.Property(scan => scan.Progress).HasColumnName("progress");
        builder.Property(scan => scan.CurrentPhase).HasColumnName("current_phase").HasMaxLength(160);
        builder.Property(scan => scan.TriggeredBy).HasColumnName("triggered_by").HasMaxLength(160);
        builder.Property(scan => scan.BaselineScanId).HasColumnName("baseline_scan_id");
        builder.Property(scan => scan.TargetFindingId).HasColumnName("target_finding_id");
        builder.Property(scan => scan.DomainsCsv).HasColumnName("domains_csv").HasMaxLength(512);
        builder.Property(scan => scan.TargetsJson).HasColumnName("targets_json");
        builder.Property(scan => scan.AuthorizationJson).HasColumnName("authorization_json");
        builder.Property(scan => scan.CoverageSummaryJson).HasColumnName("coverage_summary_json");
        builder.Property(scan => scan.CriticalCount).HasColumnName("critical_count");
        builder.Property(scan => scan.HighCount).HasColumnName("high_count");
        builder.Property(scan => scan.MediumCount).HasColumnName("medium_count");
        builder.Property(scan => scan.LowCount).HasColumnName("low_count");
        builder.Property(scan => scan.InfoCount).HasColumnName("info_count");
        builder.Property(scan => scan.RequestsSent).HasColumnName("requests_sent");
        builder.Property(scan => scan.DurationMs).HasColumnName("duration_ms");
        builder.Property(scan => scan.FailureReason).HasColumnName("failure_reason").HasMaxLength(1000);
        builder.Property(scan => scan.StartedAt).HasColumnName("started_at");
        builder.Property(scan => scan.FinishedAt).HasColumnName("finished_at");
        builder.Property(scan => scan.CreatedAt).HasColumnName("created_at");
        builder.Property(scan => scan.CreatedBy).HasColumnName("created_by").HasMaxLength(160);
        builder.Property(scan => scan.UpdatedAt).HasColumnName("updated_at");
        builder.Property(scan => scan.UpdatedBy).HasColumnName("updated_by").HasMaxLength(160);

        builder.HasIndex(scan => new { scan.TenantId, scan.CreatedAt });
        builder.HasIndex(scan => new { scan.TenantId, scan.Status });
    }
}
