using Asap.Shared.Events;

namespace Asap.Modules.Security.Domain;

public abstract record SecurityDomainEvent(DateTimeOffset OccurredAt) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();

    public abstract string Name { get; }

    public int Version => 1;
}

public sealed record SecurityScanQueued(
    Guid ScanId,
    Guid TenantId,
    string Engine,
    VulnRevealerMode Mode,
    DateTimeOffset OccurredAt) : SecurityDomainEvent(OccurredAt)
{
    public override string Name => "scan.queued";
}

public sealed record SecurityScanReverifyRequested(
    Guid ScanId,
    Guid TenantId,
    Guid FindingId,
    Guid? BaselineScanId,
    DateTimeOffset OccurredAt) : SecurityDomainEvent(OccurredAt)
{
    public override string Name => "scan.reverify.requested";
}

public sealed record SecurityScanCompleted(
    Guid ScanId,
    Guid TenantId,
    int TotalFindings,
    DateTimeOffset OccurredAt) : SecurityDomainEvent(OccurredAt)
{
    public override string Name => "scan.completed";
}

public sealed record SecurityScanFailed(
    Guid ScanId,
    Guid TenantId,
    string Reason,
    DateTimeOffset OccurredAt) : SecurityDomainEvent(OccurredAt)
{
    public override string Name => "scan.failed";
}

public sealed record SecurityScanCancelled(
    Guid ScanId,
    Guid TenantId,
    DateTimeOffset OccurredAt) : SecurityDomainEvent(OccurredAt)
{
    public override string Name => "scan.cancelled";
}
