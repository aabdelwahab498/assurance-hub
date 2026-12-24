using System.Text;
using Asap.Domain.Primitives;
using Asap.Shared.Results;

namespace Asap.Modules.Reports.Domain;

/// <summary>Generated security report artifact owned by a tenant.</summary>
public sealed class SecurityReport : AggregateRoot, ITenantOwned, IAuditable
{
    private SecurityReport(
        Guid id,
        Guid tenantId,
        Guid? scanId,
        string name,
        string kind,
        string engine,
        ReportFormat format,
        ReportLanguage language,
        string contentType,
        string contentBody,
        string generatedBy,
        DateTimeOffset createdAt)
        : base(id)
    {
        TenantId = tenantId;
        ScanId = scanId;
        Name = name;
        Kind = kind;
        Engine = engine;
        Format = format;
        Language = language;
        Direction = language == ReportLanguage.Ar ? "rtl" : "ltr";
        Status = ReportStatus.Ready;
        ContentType = contentType;
        ContentBody = contentBody;
        SizeBytes = Encoding.UTF8.GetByteCount(contentBody);
        GeneratedBy = generatedBy;
        CreatedAt = createdAt;
        UpdatedAt = createdAt;
        CreatedBy = generatedBy;
        UpdatedBy = generatedBy;
    }

    public Guid TenantId { get; }

    public Guid? ScanId { get; }

    public string Name { get; private set; }

    public string Kind { get; private set; }

    public string Engine { get; private set; }

    public ReportFormat Format { get; private set; }

    public ReportLanguage Language { get; private set; }

    public string Direction { get; private set; }

    public ReportStatus Status { get; private set; }

    public string ContentType { get; private set; }

    public string ContentBody { get; private set; }

    public long SizeBytes { get; private set; }

    public string GeneratedBy { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public string? CreatedBy { get; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public string? UpdatedBy { get; private set; }

    public static Result<SecurityReport> CreateReady(
        Guid tenantId,
        Guid? scanId,
        string name,
        string kind,
        string engine,
        ReportFormat format,
        ReportLanguage language,
        string contentType,
        string contentBody,
        string generatedBy,
        DateTimeOffset now)
    {
        if (tenantId == Guid.Empty)
        {
            return Error.Validation("TenantId is required.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            return Error.Validation("Report name is required.");
        }

        return new SecurityReport(
            Guid.NewGuid(),
            tenantId,
            scanId,
            name.Trim(),
            string.IsNullOrWhiteSpace(kind) ? "technical" : kind.Trim().ToLowerInvariant(),
            string.IsNullOrWhiteSpace(engine) ? "vulnrevealer-deterministic" : engine.Trim().ToLowerInvariant(),
            format,
            language,
            contentType,
            contentBody,
            string.IsNullOrWhiteSpace(generatedBy) ? "operator" : generatedBy.Trim(),
            now);
    }
}
