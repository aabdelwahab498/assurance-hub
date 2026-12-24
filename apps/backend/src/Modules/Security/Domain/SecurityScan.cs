using System.Text.Json;
using Asap.Domain.Primitives;
using Asap.Shared.Results;

namespace Asap.Modules.Security.Domain;

/// <summary>
/// Aggregate root representing a VulnRevealer security scan (initial or post-fix re-verification).
/// </summary>
public sealed class SecurityScan : AggregateRoot, ITenantOwned, IAuditable
{
    public const string DefaultEngine = "vulnrevealer-deterministic";

    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    /// <summary>EF Core materialization constructor.</summary>
    private SecurityScan(
        Guid id,
        Guid tenantId,
        string name,
        string engine,
        ScanProfileKind profile,
        VulnRevealerMode executionMode,
        SandboxIsolationMode isolationMode,
        ReportLanguage reportLanguage,
        SecurityScanStatus status,
        string triggeredBy,
        DateTimeOffset createdAt)
        : base(id)
    {
        TenantId = tenantId;
        Name = name;
        Engine = engine;
        Profile = profile;
        ExecutionMode = executionMode;
        IsolationMode = isolationMode;
        ReportLanguage = reportLanguage;
        Status = status;
        TriggeredBy = triggeredBy;
        CurrentPhase = "Queued for isolated worker";
        DomainsCsv = string.Empty;
        TargetsJson = "[]";
        AuthorizationJson = "{}";
        CoverageSummaryJson = "{}";
        CreatedAt = createdAt;
        UpdatedAt = createdAt;
        CreatedBy = triggeredBy;
        UpdatedBy = triggeredBy;
    }

    public Guid TenantId { get; }

    public string Name { get; private set; }

    public string Engine { get; private set; }

    public ScanProfileKind Profile { get; private set; }

    public VulnRevealerMode ExecutionMode { get; private set; }

    public SandboxIsolationMode IsolationMode { get; private set; }

    public ReportLanguage ReportLanguage { get; private set; }

    public SecurityScanStatus Status { get; private set; }

    public int Progress { get; private set; }

    public string CurrentPhase { get; private set; }

    public string TriggeredBy { get; private set; }

    public Guid? BaselineScanId { get; private set; }

    public Guid? TargetFindingId { get; private set; }

    public string DomainsCsv { get; private set; }

    public string TargetsJson { get; private set; }

    public string AuthorizationJson { get; private set; }

    public string CoverageSummaryJson { get; private set; }

    public int CriticalCount { get; private set; }

    public int HighCount { get; private set; }

    public int MediumCount { get; private set; }

    public int LowCount { get; private set; }

    public int InfoCount { get; private set; }

    public int RequestsSent { get; private set; }

    public long DurationMs { get; private set; }

    public string? FailureReason { get; private set; }

    public DateTimeOffset? StartedAt { get; private set; }

    public DateTimeOffset? FinishedAt { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public string? CreatedBy { get; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public string? UpdatedBy { get; private set; }

    public static Result<SecurityScan> Create(
        Guid tenantId,
        string? name,
        string? engine,
        ScanProfileKind profile,
        VulnRevealerMode executionMode,
        SandboxIsolationMode isolationMode,
        ReportLanguage reportLanguage,
        IReadOnlyList<string> domains,
        IReadOnlyList<ScanTargetSpec> targets,
        ScanAuthorizationAttestation? authorization,
        string triggeredBy,
        DateTimeOffset now,
        Guid? baselineScanId = null,
        Guid? targetFindingId = null)
    {
        if (tenantId == Guid.Empty)
        {
            return Error.Validation("TenantId is required.");
        }

        var trimmedName = name?.Trim() ?? string.Empty;
        if (trimmedName.Length < 3 || trimmedName.Length > 160)
        {
            return Error.Validation("Scan name must be between 3 and 160 characters.");
        }

        var scopeCheck = ScanScopeGuard.Validate(executionMode, targets, authorization);
        if (scopeCheck.IsFailure)
        {
            return scopeCheck.Error!;
        }

        var normalizedEngine = string.IsNullOrWhiteSpace(engine) ? DefaultEngine : engine.Trim().ToLowerInvariant();
        if (normalizedEngine is not (DefaultEngine or "external-agentic-adapter"))
        {
            return Error.Validation($"Unsupported engine '{engine}'.");
        }

        var scan = new SecurityScan(
            Guid.NewGuid(),
            tenantId,
            trimmedName,
            normalizedEngine,
            profile,
            executionMode,
            isolationMode,
            reportLanguage,
            SecurityScanStatus.Queued,
            string.IsNullOrWhiteSpace(triggeredBy) ? "operator" : triggeredBy.Trim(),
            now)
        {
            BaselineScanId = baselineScanId,
            TargetFindingId = targetFindingId,
            DomainsCsv = string.Join(',', domains.Where(d => !string.IsNullOrWhiteSpace(d)).Select(d => d.Trim().ToLowerInvariant()).Distinct()),
            TargetsJson = JsonSerializer.Serialize(targets, SerializerOptions),
            AuthorizationJson = JsonSerializer.Serialize(authorization, SerializerOptions),
        };

        scan.Raise(new SecurityScanQueued(scan.Id, tenantId, normalizedEngine, executionMode, now));
        if (executionMode == VulnRevealerMode.Reverify && targetFindingId.HasValue)
        {
            scan.Raise(new SecurityScanReverifyRequested(scan.Id, tenantId, targetFindingId.Value, baselineScanId, now));
        }

        return scan;
    }

    public Result MarkStarted(string phase, DateTimeOffset now)
    {
        if (Status is SecurityScanStatus.Cancelled or SecurityScanStatus.Completed)
        {
            return Result.Failure(Error.Conflict($"Cannot start scan in state '{Status}'."));
        }

        Status = SecurityScanStatus.Running;
        StartedAt ??= now;
        CurrentPhase = string.IsNullOrWhiteSpace(phase) ? "Running deterministic analyzers" : phase.Trim();
        Progress = Math.Max(Progress, 5);
        UpdatedAt = now;
        return Result.Success();
    }

    public Result UpdateProgress(int progress, string phase, DateTimeOffset now)
    {
        if (Status is SecurityScanStatus.Cancelled or SecurityScanStatus.Completed or SecurityScanStatus.Failed)
        {
            return Result.Failure(Error.Conflict($"Cannot update progress for terminal scan state '{Status}'."));
        }

        Status = SecurityScanStatus.Running;
        StartedAt ??= now;
        Progress = Math.Clamp(progress, 0, 99);
        CurrentPhase = string.IsNullOrWhiteSpace(phase) ? CurrentPhase : phase.Trim();
        UpdatedAt = now;
        return Result.Success();
    }

    public Result MarkCompleted(
        int critical,
        int high,
        int medium,
        int low,
        int info,
        int requestsSent,
        long durationMs,
        string? coverageSummaryJson,
        DateTimeOffset now)
    {
        if (Status == SecurityScanStatus.Cancelled)
        {
            return Result.Failure(Error.Conflict("Cancelled scans cannot be marked completed."));
        }

        Status = SecurityScanStatus.Completed;
        Progress = 100;
        CurrentPhase = "Completed";
        CriticalCount = Math.Max(0, critical);
        HighCount = Math.Max(0, high);
        MediumCount = Math.Max(0, medium);
        LowCount = Math.Max(0, low);
        InfoCount = Math.Max(0, info);
        RequestsSent = Math.Max(0, requestsSent);
        DurationMs = Math.Max(0, durationMs);
        CoverageSummaryJson = string.IsNullOrWhiteSpace(coverageSummaryJson) ? "{}" : coverageSummaryJson;
        StartedAt ??= now;
        FinishedAt = now;
        UpdatedAt = now;

        var total = CriticalCount + HighCount + MediumCount + LowCount + InfoCount;
        Raise(new SecurityScanCompleted(Id, TenantId, total, now));
        return Result.Success();
    }

    public Result MarkFailed(string reason, DateTimeOffset now)
    {
        if (Status is SecurityScanStatus.Completed or SecurityScanStatus.Cancelled)
        {
            return Result.Failure(Error.Conflict($"Cannot fail scan in state '{Status}'."));
        }

        Status = SecurityScanStatus.Failed;
        FailureReason = string.IsNullOrWhiteSpace(reason) ? "Worker reported failure." : reason.Trim();
        CurrentPhase = "Failed";
        FinishedAt = now;
        UpdatedAt = now;
        Raise(new SecurityScanFailed(Id, TenantId, FailureReason, now));
        return Result.Success();
    }

    public Result Cancel(string actor, DateTimeOffset now)
    {
        if (Status is SecurityScanStatus.Completed or SecurityScanStatus.Failed)
        {
            return Result.Failure(Error.Conflict($"Cannot cancel scan in terminal state '{Status}'."));
        }

        if (Status == SecurityScanStatus.Cancelled)
        {
            return Result.Success();
        }

        Status = SecurityScanStatus.Cancelled;
        CurrentPhase = "Cancelled by operator";
        FinishedAt = now;
        UpdatedAt = now;
        UpdatedBy = actor;
        Raise(new SecurityScanCancelled(Id, TenantId, now));
        return Result.Success();
    }
}
