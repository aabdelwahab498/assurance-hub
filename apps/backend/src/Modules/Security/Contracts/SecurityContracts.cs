using System.Text.Json;
using Asap.Modules.Security.Domain;

namespace Asap.Modules.Security.Contracts;

public sealed record ScanTargetDto(string Label, string Type, string Identifier);

public sealed record ScanAuthorizationDto(
    string AuthorizedBy,
    string ScopeStatement,
    IReadOnlyList<string> AllowedHosts,
    IReadOnlyList<string> AllowedPaths,
    DateTimeOffset ConfirmedAt,
    string? ReferenceTicket = null);

public sealed record SeverityCountsDto(int Critical, int High, int Medium, int Low, int Info);

public sealed record ScanCoverageSummaryDto(
    bool Complete,
    int ExecutedChecks,
    int TotalChecks,
    int SkippedChecks,
    IReadOnlyList<string> Gaps);

public sealed record SecurityScanDto(
    Guid Id,
    string Name,
    string Engine,
    string Profile,
    string ExecutionMode,
    string IsolationMode,
    string ReportLanguage,
    IReadOnlyList<string> Domains,
    IReadOnlyList<ScanTargetDto> Targets,
    string Status,
    int Progress,
    string CurrentPhase,
    string TriggeredBy,
    Guid? BaselineScanId,
    Guid? TargetFindingId,
    SeverityCountsDto Findings,
    int RequestsSent,
    long DurationMs,
    ScanCoverageSummaryDto? CoverageSummary,
    string? FailureReason,
    DateTimeOffset? StartedAt,
    DateTimeOffset? FinishedAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record ScanProfileDto(
    string Id,
    string Name,
    string Description,
    string Kind,
    string Engine,
    IReadOnlyList<string> Domains,
    int MaxDurationMinutes,
    int Concurrency,
    bool Authenticated,
    bool Enabled);

public sealed record PaginatedDto<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total);

/// <summary>Integration message published onto IMessageBus for isolated VulnRevealer workers.</summary>
public sealed record ScanJobMessage(
    Guid ScanId,
    Guid TenantId,
    string JobType,
    string Engine,
    string ExecutionMode,
    string IsolationMode,
    string ReportLanguage,
    IReadOnlyList<string> Domains,
    IReadOnlyList<ScanTargetDto> Targets,
    ScanAuthorizationDto Authorization,
    Guid? BaselineScanId,
    Guid? TargetFindingId,
    DateTimeOffset RequestedAt);

public static class SecurityContractMapper
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    public static SecurityScanDto ToDto(this SecurityScan scan)
    {
        var domains = string.IsNullOrWhiteSpace(scan.DomainsCsv)
            ? []
            : scan.DomainsCsv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        var targets = DeserializeOrDefault<List<ScanTargetDto>>(scan.TargetsJson) ?? [];
        var coverage = DeserializeOrDefault<ScanCoverageSummaryDto>(scan.CoverageSummaryJson);

        return new SecurityScanDto(
            scan.Id,
            scan.Name,
            scan.Engine,
            ToWireProfile(scan.Profile),
            ToWireMode(scan.ExecutionMode),
            ToWireIsolation(scan.IsolationMode),
            scan.ReportLanguage == ReportLanguage.Ar ? "ar" : "en",
            domains,
            targets,
            ToWireStatus(scan.Status),
            scan.Progress,
            scan.CurrentPhase,
            scan.TriggeredBy,
            scan.BaselineScanId,
            scan.TargetFindingId,
            new SeverityCountsDto(scan.CriticalCount, scan.HighCount, scan.MediumCount, scan.LowCount, scan.InfoCount),
            scan.RequestsSent,
            scan.DurationMs,
            coverage is { TotalChecks: > 0 } ? coverage : null,
            scan.FailureReason,
            scan.StartedAt,
            scan.FinishedAt,
            scan.CreatedAt,
            scan.UpdatedAt);
    }

    public static string ToWireMode(VulnRevealerMode mode) => mode switch
    {
        VulnRevealerMode.StaticCode => "static-code",
        VulnRevealerMode.PassiveWebApi => "passive-web-api",
        VulnRevealerMode.HybridSafe => "hybrid-safe",
        VulnRevealerMode.Reverify => "reverify",
        _ => "hybrid-safe",
    };

    public static string ToWireIsolation(SandboxIsolationMode mode) => mode switch
    {
        SandboxIsolationMode.RestrictedSubprocess => "restricted-subprocess",
        SandboxIsolationMode.DockerSandbox => "docker-sandbox",
        _ => "restricted-subprocess",
    };

    public static string ToWireProfile(ScanProfileKind profile) => profile.ToString().ToLowerInvariant();

    public static string ToWireStatus(SecurityScanStatus status) => status.ToString().ToLowerInvariant();

    public static bool TryParseProfile(string? raw, out ScanProfileKind profile)
    {
        profile = raw?.Trim().ToLowerInvariant() switch
        {
            "quick" => ScanProfileKind.Quick,
            "full" => ScanProfileKind.Full,
            "scheduled" => ScanProfileKind.Scheduled,
            "custom" => ScanProfileKind.Custom,
            _ => ScanProfileKind.Quick,
        };
        return string.IsNullOrWhiteSpace(raw)
            || raw.Trim().ToLowerInvariant() is "quick" or "full" or "scheduled" or "custom";
    }

    public static bool TryParseMode(string? raw, out VulnRevealerMode mode)
    {
        var normalized = raw?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalized))
        {
            mode = VulnRevealerMode.HybridSafe;
            return true;
        }

        switch (normalized)
        {
            case "static-code":
                mode = VulnRevealerMode.StaticCode;
                return true;
            case "passive-web-api":
                mode = VulnRevealerMode.PassiveWebApi;
                return true;
            case "hybrid-safe":
                mode = VulnRevealerMode.HybridSafe;
                return true;
            case "reverify":
                mode = VulnRevealerMode.Reverify;
                return true;
            default:
                mode = VulnRevealerMode.HybridSafe;
                return false;
        }
    }

    public static bool TryParseIsolation(string? raw, out SandboxIsolationMode isolation)
    {
        var normalized = raw?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalized))
        {
            isolation = SandboxIsolationMode.RestrictedSubprocess;
            return true;
        }

        switch (normalized)
        {
            case "restricted-subprocess":
                isolation = SandboxIsolationMode.RestrictedSubprocess;
                return true;
            case "docker-sandbox":
                isolation = SandboxIsolationMode.DockerSandbox;
                return true;
            default:
                isolation = SandboxIsolationMode.RestrictedSubprocess;
                return false;
        }
    }

    private static T? DeserializeOrDefault<T>(string json) where T : class
    {
        if (string.IsNullOrWhiteSpace(json) || json == "{}")
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(json, SerializerOptions);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
