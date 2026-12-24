using System.Text.Json;
using Asap.Application.Abstractions;
using Asap.Modules.Security.Contracts;
using Asap.Modules.Security.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Security.Application.Commands;

public sealed record CreateSecurityScanCommand(
    Guid TenantId,
    string Name,
    string? Engine,
    string? Profile,
    string? ExecutionMode,
    string? IsolationMode,
    string? ReportLanguage,
    IReadOnlyList<string> Domains,
    IReadOnlyList<ScanTargetDto> Targets,
    ScanAuthorizationDto? Authorization,
    string TriggeredBy,
    Guid? CorrelationId = null) : ICommand<SecurityScanDto>;

public sealed record TriggerReverifyScanCommand(
    Guid TenantId,
    Guid FindingId,
    Guid? BaselineScanId,
    string? TargetIdentifier,
    string? TargetType,
    ScanAuthorizationDto? Authorization,
    string? ReportLanguage,
    string TriggeredBy,
    Guid? CorrelationId = null) : ICommand<SecurityScanDto>;

public sealed record CancelSecurityScanCommand(
    Guid TenantId,
    Guid ScanId,
    string Actor) : ICommand;

public sealed record UpdateSecurityScanResultCommand(
    Guid TenantId,
    Guid ScanId,
    string Status,
    int Progress,
    string? Phase,
    int Critical,
    int High,
    int Medium,
    int Low,
    int Info,
    int RequestsSent,
    long DurationMs,
    ScanCoverageSummaryDto? CoverageSummary,
    string? FailureReason) : ICommand<SecurityScanDto>;

internal sealed class CreateSecurityScanHandler(
    ISecurityScanStore scans,
    IUnitOfWork unitOfWork,
    IMessageBus messageBus,
    IClock clock)
    : ICommandHandler<CreateSecurityScanCommand, SecurityScanDto>
{
    public async Task<Result<SecurityScanDto>> HandleAsync(
        CreateSecurityScanCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!SecurityContractMapper.TryParseProfile(command.Profile, out var profile))
        {
            return Error.Validation($"Unsupported scan profile '{command.Profile}'.");
        }

        if (!SecurityContractMapper.TryParseMode(command.ExecutionMode, out var mode))
        {
            return Error.Validation($"Unsupported execution mode '{command.ExecutionMode}'.");
        }

        if (!SecurityContractMapper.TryParseIsolation(command.IsolationMode, out var isolation))
        {
            return Error.Validation($"Unsupported isolation mode '{command.IsolationMode}'.");
        }

        var lang = string.Equals(command.ReportLanguage, "en", StringComparison.OrdinalIgnoreCase)
            ? ReportLanguage.En
            : ReportLanguage.Ar;

        var now = clock.UtcNow;
        var targetSpecs = command.Targets
            .Select(t => new ScanTargetSpec(t.Label, t.Type, t.Identifier))
            .ToList();

        var attestation = command.Authorization is null
            ? null
            : new ScanAuthorizationAttestation(
                command.Authorization.AuthorizedBy,
                command.Authorization.ScopeStatement,
                command.Authorization.AllowedHosts,
                command.Authorization.AllowedPaths,
                command.Authorization.ConfirmedAt == default ? now : command.Authorization.ConfirmedAt,
                command.Authorization.ReferenceTicket);

        var created = SecurityScan.Create(
            command.TenantId,
            command.Name,
            command.Engine,
            profile,
            mode,
            isolation,
            lang,
            command.Domains.Count == 0 ? ["web", "api", "secrets", "configuration", "dependency"] : command.Domains,
            targetSpecs,
            attestation,
            command.TriggeredBy,
            now);

        if (created.IsFailure)
        {
            return created.Error!;
        }

        var scan = created.Value;
        await scans.AddAsync(scan, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        var job = new ScanJobMessage(
            scan.Id,
            scan.TenantId,
            "scan.security",
            scan.Engine,
            SecurityContractMapper.ToWireMode(scan.ExecutionMode),
            SecurityContractMapper.ToWireIsolation(scan.IsolationMode),
            scan.ReportLanguage == ReportLanguage.Ar ? "ar" : "en",
            command.Domains,
            command.Targets,
            command.Authorization!,
            scan.BaselineScanId,
            scan.TargetFindingId,
            now);

        await messageBus.PublishAsync(
            job,
            new PublishOptions("scan.security", command.CorrelationId),
            cancellationToken).ConfigureAwait(false);

        return scan.ToDto();
    }
}

internal sealed class TriggerReverifyScanHandler(
    ISecurityScanStore scans,
    IUnitOfWork unitOfWork,
    IMessageBus messageBus,
    IClock clock)
    : ICommandHandler<TriggerReverifyScanCommand, SecurityScanDto>
{
    public async Task<Result<SecurityScanDto>> HandleAsync(
        TriggerReverifyScanCommand command,
        CancellationToken cancellationToken = default)
    {
        if (command.FindingId == Guid.Empty)
        {
            return Error.Validation("FindingId is required for post-fix re-verification.");
        }

        var targetType = string.IsNullOrWhiteSpace(command.TargetType) ? "repository" : command.TargetType.Trim();
        var targetIdentifier = string.IsNullOrWhiteSpace(command.TargetIdentifier)
            ? "./"
            : command.TargetIdentifier.Trim();

        var targets = new List<ScanTargetSpec>
        {
            new($"Re-verify {command.FindingId:N}", targetType, targetIdentifier),
        };

        var now = clock.UtcNow;
        var attestation = command.Authorization is null
            ? null
            : new ScanAuthorizationAttestation(
                command.Authorization.AuthorizedBy,
                command.Authorization.ScopeStatement,
                command.Authorization.AllowedHosts,
                command.Authorization.AllowedPaths,
                command.Authorization.ConfirmedAt == default ? now : command.Authorization.ConfirmedAt,
                command.Authorization.ReferenceTicket);

        var lang = string.Equals(command.ReportLanguage, "en", StringComparison.OrdinalIgnoreCase)
            ? ReportLanguage.En
            : ReportLanguage.Ar;

        var created = SecurityScan.Create(
            command.TenantId,
            $"VulnRevealer Re-verification ({command.FindingId.ToString("N")[..8]})",
            SecurityScan.DefaultEngine,
            ScanProfileKind.Custom,
            VulnRevealerMode.Reverify,
            SandboxIsolationMode.RestrictedSubprocess,
            lang,
            ["web", "api", "configuration", "secrets"],
            targets,
            attestation,
            command.TriggeredBy,
            now,
            command.BaselineScanId,
            command.FindingId);

        if (created.IsFailure)
        {
            return created.Error!;
        }

        var scan = created.Value;
        await scans.AddAsync(scan, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        var job = new ScanJobMessage(
            scan.Id,
            scan.TenantId,
            "scan.reverify",
            scan.Engine,
            "reverify",
            SecurityContractMapper.ToWireIsolation(scan.IsolationMode),
            scan.ReportLanguage == ReportLanguage.Ar ? "ar" : "en",
            ["web", "api", "configuration", "secrets"],
            [new ScanTargetDto(targets[0].Label, targets[0].Type, targets[0].Identifier)],
            command.Authorization!,
            command.BaselineScanId,
            command.FindingId,
            now);

        await messageBus.PublishAsync(
            job,
            new PublishOptions("scan.reverify", command.CorrelationId),
            cancellationToken).ConfigureAwait(false);

        return scan.ToDto();
    }
}

internal sealed class CancelSecurityScanHandler(
    ISecurityScanStore scans,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<CancelSecurityScanCommand>
{
    public async Task<Result> HandleAsync(CancelSecurityScanCommand command, CancellationToken cancellationToken = default)
    {
        var scan = await scans.FindByIdAsync(command.TenantId, command.ScanId, cancellationToken).ConfigureAwait(false);
        if (scan is null)
        {
            return Result.Failure(Error.NotFound($"Security scan '{command.ScanId}' was not found."));
        }

        var cancelled = scan.Cancel(command.Actor, clock.UtcNow);
        if (cancelled.IsFailure)
        {
            return cancelled;
        }

        await scans.UpdateAsync(scan, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return Result.Success();
    }
}

internal sealed class UpdateSecurityScanResultHandler(
    ISecurityScanStore scans,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<UpdateSecurityScanResultCommand, SecurityScanDto>
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    public async Task<Result<SecurityScanDto>> HandleAsync(
        UpdateSecurityScanResultCommand command,
        CancellationToken cancellationToken = default)
    {
        var scan = await scans.FindByIdAsync(command.TenantId, command.ScanId, cancellationToken).ConfigureAwait(false);
        if (scan is null)
        {
            return Error.NotFound($"Security scan '{command.ScanId}' was not found.");
        }

        var now = clock.UtcNow;
        var normalized = command.Status.Trim().ToLowerInvariant();
        Result outcome = normalized switch
        {
            "running" => command.Progress > 0
                ? scan.UpdateProgress(command.Progress, command.Phase ?? "Running", now)
                : scan.MarkStarted(command.Phase ?? "Running", now),
            "completed" => scan.MarkCompleted(
                command.Critical,
                command.High,
                command.Medium,
                command.Low,
                command.Info,
                command.RequestsSent,
                command.DurationMs,
                command.CoverageSummary is null ? null : JsonSerializer.Serialize(command.CoverageSummary, SerializerOptions),
                now),
            "failed" => scan.MarkFailed(command.FailureReason ?? "Scan failed.", now),
            _ => Result.Failure(Error.Validation($"Unsupported status transition '{command.Status}'.")),
        };

        if (outcome.IsFailure)
        {
            return outcome.Error!;
        }

        await scans.UpdateAsync(scan, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return scan.ToDto();
    }
}
