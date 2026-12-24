using Asap.Modules.Findings.Domain;

namespace Asap.Modules.Findings.Contracts;

public sealed record FindingDto(
    Guid Id,
    string Key,
    Guid ScanId,
    string Engine,
    string Fingerprint,
    string Title,
    string Description,
    string Domain,
    string Category,
    string Severity,
    string Status,
    string RuleId,
    string? Cwe,
    string? Owasp,
    double CvssScore,
    string Confidence,
    string Location,
    string? FilePath,
    int? LineNumber,
    string? Url,
    string EvidenceSummary,
    string RemediationSteps,
    string? Counterevidence,
    bool Redacted,
    string VerificationState,
    int Occurrences,
    string? Assignee,
    DateTimeOffset FirstSeenAt,
    DateTimeOffset LastSeenAt,
    DateTimeOffset? LastVerifiedAt,
    DateTimeOffset? ResolvedAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record FindingVerificationDto(
    Guid Id,
    Guid FindingId,
    Guid? BaselineScanId,
    Guid ReverifyScanId,
    string Outcome,
    string BeforeSummary,
    string AfterSummary,
    string TriggeredBy,
    DateTimeOffset VerifiedAt);

public sealed record FindingTimelineDto(
    Guid Id,
    Guid FindingId,
    string Kind,
    string Actor,
    string Summary,
    DateTimeOffset At);

public sealed record FacetCountDto(string Value, int Count);

public sealed record FindingFacetsDto(
    IReadOnlyList<FacetCountDto> Severities,
    IReadOnlyList<FacetCountDto> Domains,
    IReadOnlyList<FacetCountDto> Statuses);

public sealed record PaginatedFindingsDto(IReadOnlyList<FindingDto> Items, int Page, int PageSize, int Total);

public sealed record IngestFindingInput(
    string Engine,
    string? Fingerprint,
    string Title,
    string Description,
    string Domain,
    string Category,
    string Severity,
    string RuleId,
    string Location,
    string? Cwe = null,
    string? Owasp = null,
    double CvssScore = 0,
    string? Confidence = null,
    string? FilePath = null,
    int? LineNumber = null,
    string? Url = null,
    string? EvidenceSummary = null,
    string? RemediationSteps = null,
    string? Counterevidence = null,
    bool Redacted = true);

public sealed record IngestFindingsBatchResultDto(int Created, int Deduplicated, IReadOnlyList<FindingDto> Findings);

public static class FindingContractMapper
{
    public static FindingDto ToDto(this Finding finding) =>
        new(
            finding.Id,
            finding.Key,
            finding.ScanId,
            finding.Engine,
            finding.Fingerprint,
            finding.Title,
            finding.Description,
            finding.Domain,
            finding.Category,
            finding.Severity.ToString().ToLowerInvariant(),
            ToWireStatus(finding.Status),
            finding.RuleId,
            finding.Cwe,
            finding.Owasp,
            finding.CvssScore,
            finding.Confidence,
            finding.Location,
            finding.FilePath,
            finding.LineNumber,
            finding.Url,
            finding.EvidenceSummary,
            finding.RemediationSteps,
            finding.Counterevidence,
            finding.Redacted,
            ToWireVerification(finding.VerificationState),
            finding.Occurrences,
            finding.Assignee,
            finding.FirstSeenAt,
            finding.LastSeenAt,
            finding.LastVerifiedAt,
            finding.ResolvedAt,
            finding.CreatedAt,
            finding.UpdatedAt);

    public static FindingVerificationDto ToDto(this FindingVerificationRecord record) =>
        new(
            record.Id,
            record.FindingId,
            record.BaselineScanId,
            record.ReverifyScanId,
            ToWireVerification(record.Outcome),
            record.BeforeSummary,
            record.AfterSummary,
            record.TriggeredBy,
            record.VerifiedAt);

    public static FindingTimelineDto ToDto(this FindingTimelineItem item) =>
        new(item.Id, item.FindingId, item.Kind, item.Actor, item.Summary, item.OccurredAt);

    public static string ToWireStatus(FindingStatus status) => status switch
    {
        FindingStatus.InProgress => "in-progress",
        _ => status.ToString().ToLowerInvariant(),
    };

    public static string ToWireVerification(VerificationState state) => state switch
    {
        VerificationState.NeedsReview => "needs-review",
        _ => state.ToString().ToLowerInvariant(),
    };

    public static bool TryParseSeverity(string? raw, out FindingSeverity severity)
    {
        severity = raw?.Trim().ToLowerInvariant() switch
        {
            "critical" => FindingSeverity.Critical,
            "high" => FindingSeverity.High,
            "medium" => FindingSeverity.Medium,
            "low" => FindingSeverity.Low,
            "info" => FindingSeverity.Info,
            _ => FindingSeverity.Medium,
        };
        return raw?.Trim().ToLowerInvariant() is "critical" or "high" or "medium" or "low" or "info";
    }

    public static bool TryParseStatus(string? raw, out FindingStatus status)
    {
        var normalized = raw?.Trim().ToLowerInvariant();
        switch (normalized)
        {
            case "open": status = FindingStatus.Open; return true;
            case "triaged": status = FindingStatus.Triaged; return true;
            case "in-progress": status = FindingStatus.InProgress; return true;
            case "resolved": status = FindingStatus.Resolved; return true;
            case "closed": status = FindingStatus.Closed; return true;
            case "reopened": status = FindingStatus.Reopened; return true;
            case "ignored": status = FindingStatus.Ignored; return true;
            default: status = FindingStatus.Open; return false;
        }
    }

    public static bool TryParseVerification(string? raw, out VerificationState state)
    {
        var normalized = raw?.Trim().ToLowerInvariant();
        switch (normalized)
        {
            case "passed": state = VerificationState.Passed; return true;
            case "failed": state = VerificationState.Failed; return true;
            case "needs-review": state = VerificationState.NeedsReview; return true;
            case "pending": state = VerificationState.Pending; return true;
            case "unverified": state = VerificationState.Unverified; return true;
            default: state = VerificationState.NeedsReview; return false;
        }
    }
}
