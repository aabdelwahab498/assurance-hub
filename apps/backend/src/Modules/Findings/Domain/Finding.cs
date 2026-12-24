using System.Security.Cryptography;
using System.Text;
using Asap.Domain.Primitives;
using Asap.Shared.Events;
using Asap.Shared.Results;

namespace Asap.Modules.Findings.Domain;

public sealed record FindingDetectedEvent(
    Guid FindingId,
    Guid TenantId,
    Guid ScanId,
    string Fingerprint,
    FindingSeverity Severity,
    DateTimeOffset OccurredAt) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();

    public string Name => "finding.detected";

    public int Version => 1;
}

public sealed record FindingVerifiedEvent(
    Guid FindingId,
    Guid TenantId,
    Guid ReverifyScanId,
    VerificationState Outcome,
    DateTimeOffset OccurredAt) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();

    public string Name => "finding.verified";

    public int Version => 1;
}

/// <summary>
/// Security finding aggregate with deterministic fingerprint deduplication and post-fix verification tracking.
/// </summary>
public sealed class Finding : AggregateRoot, ITenantOwned, IAuditable
{
    private Finding(
        Guid id,
        Guid tenantId,
        string key,
        Guid scanId,
        string engine,
        string fingerprint,
        string title,
        string description,
        string domain,
        string category,
        FindingSeverity severity,
        string ruleId,
        string location,
        DateTimeOffset createdAt)
        : base(id)
    {
        TenantId = tenantId;
        Key = key;
        ScanId = scanId;
        Engine = engine;
        Fingerprint = fingerprint;
        Title = title;
        Description = description;
        Domain = domain;
        Category = category;
        Severity = severity;
        Status = FindingStatus.Open;
        RuleId = ruleId;
        Location = location;
        Confidence = "medium";
        EvidenceSummary = string.Empty;
        RemediationSteps = string.Empty;
        VerificationState = VerificationState.Unverified;
        Occurrences = 1;
        FirstSeenAt = createdAt;
        LastSeenAt = createdAt;
        CreatedAt = createdAt;
        UpdatedAt = createdAt;
        CreatedBy = engine;
        UpdatedBy = engine;
    }

    public Guid TenantId { get; }

    public string Key { get; }

    public Guid ScanId { get; private set; }

    public string Engine { get; private set; }

    public string Fingerprint { get; }

    public string Title { get; private set; }

    public string Description { get; private set; }

    public string Domain { get; private set; }

    public string Category { get; private set; }

    public FindingSeverity Severity { get; private set; }

    public FindingStatus Status { get; private set; }

    public string RuleId { get; private set; }

    public string? Cwe { get; private set; }

    public string? Owasp { get; private set; }

    public double CvssScore { get; private set; }

    public string Confidence { get; private set; }

    public string Location { get; private set; }

    public string? FilePath { get; private set; }

    public int? LineNumber { get; private set; }

    public string? Url { get; private set; }

    public string EvidenceSummary { get; private set; }

    public string RemediationSteps { get; private set; }

    public string? Counterevidence { get; private set; }

    public bool Redacted { get; private set; }

    public VerificationState VerificationState { get; private set; }

    public int Occurrences { get; private set; }

    public string? Assignee { get; private set; }

    public DateTimeOffset FirstSeenAt { get; }

    public DateTimeOffset LastSeenAt { get; private set; }

    public DateTimeOffset? LastVerifiedAt { get; private set; }

    public DateTimeOffset? ResolvedAt { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public string? CreatedBy { get; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public string? UpdatedBy { get; private set; }

    public static string ComputeFingerprint(string ruleId, string location, string? cwe = null)
    {
        var canonical = $"{ruleId.Trim().ToLowerInvariant()}|{location.Trim().ToLowerInvariant()}|{(cwe ?? string.Empty).Trim().ToUpperInvariant()}";
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(canonical));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    public static Result<Finding> Create(
        Guid tenantId,
        string key,
        Guid scanId,
        string engine,
        string? fingerprint,
        string title,
        string description,
        string domain,
        string category,
        FindingSeverity severity,
        string ruleId,
        string location,
        DateTimeOffset now,
        string? cwe = null,
        string? owasp = null,
        double cvssScore = 0,
        string? confidence = null,
        string? filePath = null,
        int? lineNumber = null,
        string? url = null,
        string? evidenceSummary = null,
        string? remediationSteps = null,
        string? counterevidence = null,
        bool redacted = true)
    {
        if (tenantId == Guid.Empty)
        {
            return Error.Validation("TenantId is required.");
        }

        if (scanId == Guid.Empty)
        {
            return Error.Validation("ScanId is required.");
        }

        var cleanTitle = title?.Trim() ?? string.Empty;
        if (cleanTitle.Length == 0)
        {
            return Error.Validation("Finding title is required.");
        }

        var cleanRule = ruleId?.Trim() ?? string.Empty;
        if (cleanRule.Length == 0)
        {
            return Error.Validation("RuleId is required.");
        }

        var cleanLocation = location?.Trim() ?? string.Empty;
        if (cleanLocation.Length == 0)
        {
            return Error.Validation("Location is required.");
        }

        var resolvedFingerprint = string.IsNullOrWhiteSpace(fingerprint)
            ? ComputeFingerprint(cleanRule, cleanLocation, cwe)
            : fingerprint.Trim().ToLowerInvariant();

        var finding = new Finding(
            Guid.NewGuid(),
            tenantId,
            string.IsNullOrWhiteSpace(key) ? $"VR-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}" : key.Trim(),
            scanId,
            string.IsNullOrWhiteSpace(engine) ? "vulnrevealer-deterministic" : engine.Trim().ToLowerInvariant(),
            resolvedFingerprint,
            cleanTitle,
            description?.Trim() ?? string.Empty,
            string.IsNullOrWhiteSpace(domain) ? "web" : domain.Trim().ToLowerInvariant(),
            string.IsNullOrWhiteSpace(category) ? "security" : category.Trim(),
            severity,
            cleanRule,
            cleanLocation,
            now)
        {
            Cwe = string.IsNullOrWhiteSpace(cwe) ? null : cwe.Trim().ToUpperInvariant(),
            Owasp = string.IsNullOrWhiteSpace(owasp) ? null : owasp.Trim(),
            CvssScore = Math.Clamp(cvssScore, 0.0, 10.0),
            Confidence = string.IsNullOrWhiteSpace(confidence) ? "medium" : confidence.Trim().ToLowerInvariant(),
            FilePath = string.IsNullOrWhiteSpace(filePath) ? null : filePath.Trim(),
            LineNumber = lineNumber,
            Url = string.IsNullOrWhiteSpace(url) ? null : url.Trim(),
            EvidenceSummary = evidenceSummary?.Trim() ?? string.Empty,
            RemediationSteps = remediationSteps?.Trim() ?? string.Empty,
            Counterevidence = string.IsNullOrWhiteSpace(counterevidence) ? null : counterevidence.Trim(),
            Redacted = redacted,
        };

        finding.Raise(new FindingDetectedEvent(finding.Id, tenantId, scanId, resolvedFingerprint, severity, now));
        return finding;
    }

    public void RecordRecurrence(Guid latestScanId, string? evidenceSummary, DateTimeOffset now)
    {
        ScanId = latestScanId;
        Occurrences += 1;
        LastSeenAt = now;
        UpdatedAt = now;
        if (!string.IsNullOrWhiteSpace(evidenceSummary))
        {
            EvidenceSummary = evidenceSummary.Trim();
        }

        if (Status == FindingStatus.Resolved)
        {
            Status = FindingStatus.Reopened;
            ResolvedAt = null;
        }
    }

    public Result UpdateStatus(FindingStatus nextStatus, string actor, DateTimeOffset now)
    {
        Status = nextStatus;
        UpdatedAt = now;
        UpdatedBy = actor;
        ResolvedAt = nextStatus is FindingStatus.Resolved or FindingStatus.Closed ? now : null;
        return Result.Success();
    }

    public void Assign(string assignee, string actor, DateTimeOffset now)
    {
        Assignee = assignee.Trim();
        UpdatedAt = now;
        UpdatedBy = actor;
    }

    public void ApplyVerificationOutcome(Guid reverifyScanId, VerificationState outcome, string actor, DateTimeOffset now)
    {
        VerificationState = outcome;
        LastVerifiedAt = now;
        UpdatedAt = now;
        UpdatedBy = actor;

        if (outcome == VerificationState.Passed)
        {
            Status = FindingStatus.Resolved;
            ResolvedAt = now;
        }
        else if (outcome == VerificationState.Failed && Status is FindingStatus.Resolved or FindingStatus.Closed)
        {
            Status = FindingStatus.Reopened;
            ResolvedAt = null;
        }

        Raise(new FindingVerifiedEvent(Id, TenantId, reverifyScanId, outcome, now));
    }
}

public sealed class FindingVerificationRecord : Entity, ITenantOwned
{
    private FindingVerificationRecord(
        Guid id,
        Guid tenantId,
        Guid findingId,
        Guid? baselineScanId,
        Guid reverifyScanId,
        VerificationState outcome,
        string beforeSummary,
        string afterSummary,
        string triggeredBy,
        DateTimeOffset verifiedAt)
        : base(id)
    {
        TenantId = tenantId;
        FindingId = findingId;
        BaselineScanId = baselineScanId;
        ReverifyScanId = reverifyScanId;
        Outcome = outcome;
        BeforeSummary = beforeSummary;
        AfterSummary = afterSummary;
        TriggeredBy = triggeredBy;
        VerifiedAt = verifiedAt;
    }

    public Guid TenantId { get; }

    public Guid FindingId { get; }

    public Guid? BaselineScanId { get; }

    public Guid ReverifyScanId { get; }

    public VerificationState Outcome { get; }

    public string BeforeSummary { get; }

    public string AfterSummary { get; }

    public string TriggeredBy { get; }

    public DateTimeOffset VerifiedAt { get; }

    public static FindingVerificationRecord Create(
        Guid tenantId,
        Guid findingId,
        Guid? baselineScanId,
        Guid reverifyScanId,
        VerificationState outcome,
        string beforeSummary,
        string afterSummary,
        string triggeredBy,
        DateTimeOffset verifiedAt) =>
        new(
            Guid.NewGuid(),
            tenantId,
            findingId,
            baselineScanId,
            reverifyScanId,
            outcome,
            beforeSummary.Trim(),
            afterSummary.Trim(),
            string.IsNullOrWhiteSpace(triggeredBy) ? "vulnrevealer" : triggeredBy.Trim(),
            verifiedAt);
}

public sealed class FindingTimelineItem : Entity, ITenantOwned
{
    private FindingTimelineItem(
        Guid id,
        Guid tenantId,
        Guid findingId,
        string kind,
        string actor,
        string summary,
        DateTimeOffset occurredAt)
        : base(id)
    {
        TenantId = tenantId;
        FindingId = findingId;
        Kind = kind;
        Actor = actor;
        Summary = summary;
        OccurredAt = occurredAt;
    }

    public Guid TenantId { get; }

    public Guid FindingId { get; }

    public string Kind { get; }

    public string Actor { get; }

    public string Summary { get; }

    public DateTimeOffset OccurredAt { get; }

    public static FindingTimelineItem Create(
        Guid tenantId,
        Guid findingId,
        string kind,
        string actor,
        string summary,
        DateTimeOffset occurredAt) =>
        new(Guid.NewGuid(), tenantId, findingId, kind, actor, summary, occurredAt);
}
