using Asap.Modules.Findings.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Asap.Modules.Findings.Infrastructure.Persistence;

internal sealed class FindingConfiguration : IEntityTypeConfiguration<Finding>
{
    public void Configure(EntityTypeBuilder<Finding> builder)
    {
        builder.ToTable("findings");
        builder.HasKey(f => f.Id);
        builder.Ignore(f => f.DomainEvents);

        builder.Property(f => f.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(f => f.Key).HasColumnName("key").HasMaxLength(32).IsRequired();
        builder.Property(f => f.ScanId).HasColumnName("scan_id").IsRequired();
        builder.Property(f => f.Engine).HasColumnName("engine").HasMaxLength(64).IsRequired();
        builder.Property(f => f.Fingerprint).HasColumnName("fingerprint").HasMaxLength(128).IsRequired();
        builder.Property(f => f.Title).HasColumnName("title").HasMaxLength(256).IsRequired();
        builder.Property(f => f.Description).HasColumnName("description");
        builder.Property(f => f.Domain).HasColumnName("domain").HasMaxLength(64);
        builder.Property(f => f.Category).HasColumnName("category").HasMaxLength(128);
        builder.Property(f => f.Severity).HasColumnName("severity").HasConversion<string>().HasMaxLength(32);
        builder.Property(f => f.Status).HasColumnName("status").HasConversion<string>().HasMaxLength(32);
        builder.Property(f => f.RuleId).HasColumnName("rule_id").HasMaxLength(128).IsRequired();
        builder.Property(f => f.Cwe).HasColumnName("cwe").HasMaxLength(32);
        builder.Property(f => f.Owasp).HasColumnName("owasp").HasMaxLength(64);
        builder.Property(f => f.CvssScore).HasColumnName("cvss_score");
        builder.Property(f => f.Confidence).HasColumnName("confidence").HasMaxLength(32);
        builder.Property(f => f.Location).HasColumnName("location").HasMaxLength(512).IsRequired();
        builder.Property(f => f.FilePath).HasColumnName("file_path").HasMaxLength(512);
        builder.Property(f => f.LineNumber).HasColumnName("line_number");
        builder.Property(f => f.Url).HasColumnName("url").HasMaxLength(1024);
        builder.Property(f => f.EvidenceSummary).HasColumnName("evidence_summary");
        builder.Property(f => f.RemediationSteps).HasColumnName("remediation_steps");
        builder.Property(f => f.Counterevidence).HasColumnName("counterevidence");
        builder.Property(f => f.Redacted).HasColumnName("redacted");
        builder.Property(f => f.VerificationState).HasColumnName("verification_state").HasConversion<string>().HasMaxLength(32);
        builder.Property(f => f.Occurrences).HasColumnName("occurrences");
        builder.Property(f => f.Assignee).HasColumnName("assignee").HasMaxLength(160);
        builder.Property(f => f.FirstSeenAt).HasColumnName("first_seen_at");
        builder.Property(f => f.LastSeenAt).HasColumnName("last_seen_at");
        builder.Property(f => f.LastVerifiedAt).HasColumnName("last_verified_at");
        builder.Property(f => f.ResolvedAt).HasColumnName("resolved_at");
        builder.Property(f => f.CreatedAt).HasColumnName("created_at");
        builder.Property(f => f.CreatedBy).HasColumnName("created_by").HasMaxLength(160);
        builder.Property(f => f.UpdatedAt).HasColumnName("updated_at");
        builder.Property(f => f.UpdatedBy).HasColumnName("updated_by").HasMaxLength(160);

        builder.HasIndex(f => new { f.TenantId, f.Fingerprint }).IsUnique();
        builder.HasIndex(f => new { f.TenantId, f.ScanId });
    }
}

internal sealed class FindingVerificationRecordConfiguration : IEntityTypeConfiguration<FindingVerificationRecord>
{
    public void Configure(EntityTypeBuilder<FindingVerificationRecord> builder)
    {
        builder.ToTable("finding_verifications");
        builder.HasKey(r => r.Id);
        builder.Ignore(r => r.DomainEvents);

        builder.Property(r => r.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(r => r.FindingId).HasColumnName("finding_id").IsRequired();
        builder.Property(r => r.BaselineScanId).HasColumnName("baseline_scan_id");
        builder.Property(r => r.ReverifyScanId).HasColumnName("reverify_scan_id").IsRequired();
        builder.Property(r => r.Outcome).HasColumnName("outcome").HasConversion<string>().HasMaxLength(32);
        builder.Property(r => r.BeforeSummary).HasColumnName("before_summary");
        builder.Property(r => r.AfterSummary).HasColumnName("after_summary");
        builder.Property(r => r.TriggeredBy).HasColumnName("triggered_by").HasMaxLength(160);
        builder.Property(r => r.VerifiedAt).HasColumnName("verified_at");

        builder.HasIndex(r => new { r.TenantId, r.FindingId });
    }
}

internal sealed class FindingTimelineItemConfiguration : IEntityTypeConfiguration<FindingTimelineItem>
{
    public void Configure(EntityTypeBuilder<FindingTimelineItem> builder)
    {
        builder.ToTable("finding_timeline");
        builder.HasKey(t => t.Id);
        builder.Ignore(t => t.DomainEvents);

        builder.Property(t => t.TenantId).HasColumnName("tenant_id").IsRequired();
        builder.Property(t => t.FindingId).HasColumnName("finding_id").IsRequired();
        builder.Property(t => t.Kind).HasColumnName("kind").HasMaxLength(64).IsRequired();
        builder.Property(t => t.Actor).HasColumnName("actor").HasMaxLength(160).IsRequired();
        builder.Property(t => t.Summary).HasColumnName("summary").HasMaxLength(1000).IsRequired();
        builder.Property(t => t.OccurredAt).HasColumnName("occurred_at");

        builder.HasIndex(t => new { t.TenantId, t.FindingId });
    }
}
