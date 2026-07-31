namespace Asap.Domain.Primitives;

/// <summary>Marks an aggregate as tenant-scoped; enforced by a global query filter later.</summary>
public interface ITenantOwned
{
    Guid TenantId { get; }
}

/// <summary>Auditing contract mirrored from the frozen frontend AuditableEntity contract.</summary>
public interface IAuditable
{
    DateTimeOffset CreatedAt { get; }
    string? CreatedBy { get; }
    DateTimeOffset UpdatedAt { get; }
    string? UpdatedBy { get; }
}
