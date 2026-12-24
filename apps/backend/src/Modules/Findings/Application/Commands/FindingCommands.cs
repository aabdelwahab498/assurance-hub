using Asap.Application.Abstractions;
using Asap.Modules.Findings.Contracts;
using Asap.Modules.Findings.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Findings.Application.Commands;

public sealed record IngestFindingsCommand(
    Guid TenantId,
    Guid ScanId,
    IReadOnlyList<IngestFindingInput> Items) : ICommand<IngestFindingsBatchResultDto>;

public sealed record UpdateFindingStatusCommand(
    Guid TenantId,
    Guid FindingId,
    string Status,
    string Actor) : ICommand<FindingDto>;

public sealed record RecordFindingVerificationCommand(
    Guid TenantId,
    Guid FindingId,
    Guid? BaselineScanId,
    Guid ReverifyScanId,
    string Outcome,
    string BeforeSummary,
    string AfterSummary,
    string TriggeredBy) : ICommand<FindingVerificationDto>;

internal sealed class IngestFindingsHandler(
    IFindingStore findings,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<IngestFindingsCommand, IngestFindingsBatchResultDto>
{
    public async Task<Result<IngestFindingsBatchResultDto>> HandleAsync(
        IngestFindingsCommand command,
        CancellationToken cancellationToken = default)
    {
        if (command.TenantId == Guid.Empty || command.ScanId == Guid.Empty)
        {
            return Error.Validation("TenantId and ScanId are required.");
        }

        var now = clock.UtcNow;
        var createdCount = 0;
        var deduplicatedCount = 0;
        var results = new List<FindingDto>();

        var existingCount = (await findings.ListAllForTenantAsync(command.TenantId, null, cancellationToken).ConfigureAwait(false)).Count;

        foreach (var item in command.Items)
        {
            if (!FindingContractMapper.TryParseSeverity(item.Severity, out var severity))
            {
                return Error.Validation($"Unsupported severity '{item.Severity}'.");
            }

            var fingerprint = string.IsNullOrWhiteSpace(item.Fingerprint)
                ? Finding.ComputeFingerprint(item.RuleId, item.Location, item.Cwe)
                : item.Fingerprint.Trim().ToLowerInvariant();

            var existing = await findings.FindByFingerprintAsync(command.TenantId, fingerprint, cancellationToken).ConfigureAwait(false);
            if (existing is not null)
            {
                existing.RecordRecurrence(command.ScanId, item.EvidenceSummary, now);
                await findings.UpdateAsync(existing, cancellationToken).ConfigureAwait(false);
                await findings.AddTimelineAsync(
                    FindingTimelineItem.Create(
                        command.TenantId,
                        existing.Id,
                        "detected",
                        item.Engine,
                        $"Finding observed again in scan {command.ScanId:N} (occurrence #{existing.Occurrences}).",
                        now),
                    cancellationToken).ConfigureAwait(false);
                deduplicatedCount += 1;
                results.Add(existing.ToDto());
                continue;
            }

            existingCount += 1;
            var key = $"VR-{existingCount:D4}";
            var created = Finding.Create(
                command.TenantId,
                key,
                command.ScanId,
                item.Engine,
                fingerprint,
                item.Title,
                item.Description,
                item.Domain,
                item.Category,
                severity,
                item.RuleId,
                item.Location,
                now,
                item.Cwe,
                item.Owasp,
                item.CvssScore,
                item.Confidence,
                item.FilePath,
                item.LineNumber,
                item.Url,
                item.EvidenceSummary,
                item.RemediationSteps,
                item.Counterevidence,
                item.Redacted);

            if (created.IsFailure)
            {
                return created.Error!;
            }

            var entity = created.Value;
            await findings.AddAsync(entity, cancellationToken).ConfigureAwait(false);
            await findings.AddTimelineAsync(
                FindingTimelineItem.Create(
                    command.TenantId,
                    entity.Id,
                    "detected",
                    entity.Engine,
                    $"{entity.RuleId} detected at {entity.Location}.",
                    now),
                cancellationToken).ConfigureAwait(false);

            createdCount += 1;
            results.Add(entity.ToDto());
        }

        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return new IngestFindingsBatchResultDto(createdCount, deduplicatedCount, results);
    }
}

internal sealed class UpdateFindingStatusHandler(
    IFindingStore findings,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<UpdateFindingStatusCommand, FindingDto>
{
    public async Task<Result<FindingDto>> HandleAsync(
        UpdateFindingStatusCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!FindingContractMapper.TryParseStatus(command.Status, out var status))
        {
            return Error.Validation($"Unsupported status '{command.Status}'.");
        }

        var finding = await findings.FindByIdAsync(command.TenantId, command.FindingId, cancellationToken).ConfigureAwait(false);
        if (finding is null)
        {
            return Error.NotFound($"Finding '{command.FindingId}' was not found.");
        }

        var now = clock.UtcNow;
        var previous = FindingContractMapper.ToWireStatus(finding.Status);
        finding.UpdateStatus(status, command.Actor, now);
        await findings.UpdateAsync(finding, cancellationToken).ConfigureAwait(false);
        await findings.AddTimelineAsync(
            FindingTimelineItem.Create(
                command.TenantId,
                finding.Id,
                status == FindingStatus.Resolved ? "resolved" : "triaged",
                command.Actor,
                $"Status changed from {previous} to {FindingContractMapper.ToWireStatus(status)}.",
                now),
            cancellationToken).ConfigureAwait(false);

        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return finding.ToDto();
    }
}

internal sealed class RecordFindingVerificationHandler(
    IFindingStore findings,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<RecordFindingVerificationCommand, FindingVerificationDto>
{
    public async Task<Result<FindingVerificationDto>> HandleAsync(
        RecordFindingVerificationCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!FindingContractMapper.TryParseVerification(command.Outcome, out var outcome))
        {
            return Error.Validation($"Unsupported verification outcome '{command.Outcome}'.");
        }

        var finding = await findings.FindByIdAsync(command.TenantId, command.FindingId, cancellationToken).ConfigureAwait(false);
        if (finding is null)
        {
            return Error.NotFound($"Finding '{command.FindingId}' was not found.");
        }

        var now = clock.UtcNow;
        finding.ApplyVerificationOutcome(command.ReverifyScanId, outcome, command.TriggeredBy, now);
        var record = FindingVerificationRecord.Create(
            command.TenantId,
            finding.Id,
            command.BaselineScanId,
            command.ReverifyScanId,
            outcome,
            command.BeforeSummary,
            command.AfterSummary,
            command.TriggeredBy,
            now);

        await findings.UpdateAsync(finding, cancellationToken).ConfigureAwait(false);
        await findings.AddVerificationAsync(record, cancellationToken).ConfigureAwait(false);
        await findings.AddTimelineAsync(
            FindingTimelineItem.Create(
                command.TenantId,
                finding.Id,
                "verified",
                command.TriggeredBy,
                $"Re-verification outcome: {FindingContractMapper.ToWireVerification(outcome)}.",
                now),
            cancellationToken).ConfigureAwait(false);

        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return record.ToDto();
    }
}
