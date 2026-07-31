using Asap.Shared.Events;

namespace Asap.Modules.Identity.Domain;

/// <summary>Base for identity domain events: supplies the event envelope fields.</summary>
public abstract record IdentityEvent(DateTimeOffset OccurredAt) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();

    public abstract string Name { get; }

    public int Version => 1;
}

/// <summary>Raised when a user aggregate is created. In-process only in Volume 3.1.</summary>
public sealed record UserCreated(Guid UserId, string Email, DateTimeOffset OccurredAt) : IdentityEvent(OccurredAt)
{
    public override string Name => "identity.user.created";
}

/// <summary>Raised when the profile of a user changes.</summary>
public sealed record UserProfileUpdated(Guid UserId, string DisplayName, DateTimeOffset OccurredAt)
    : IdentityEvent(OccurredAt)
{
    public override string Name => "identity.user.profile_updated";
}

/// <summary>Raised when a user successfully authenticates.</summary>
public sealed record UserSignedIn(Guid UserId, DateTimeOffset OccurredAt) : IdentityEvent(OccurredAt)
{
    public override string Name => "identity.user.signed_in";
}

/// <summary>Raised when a session is revoked, whether by logout, rotation or suspension.</summary>
public sealed record SessionRevoked(Guid SessionId, Guid UserId, DateTimeOffset OccurredAt) : IdentityEvent(OccurredAt)
{
    public override string Name => "identity.session.revoked";
}
