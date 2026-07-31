using Asap.Shared.Events;

namespace Asap.Modules.Identity.Domain;

/// <summary>Raised when a user aggregate is created. In-process only in Volume 3.1.</summary>
public sealed record UserCreated(Guid UserId, string Email, DateTimeOffset OccurredAt) : IDomainEvent;

/// <summary>Raised when the profile of a user changes.</summary>
public sealed record UserProfileUpdated(Guid UserId, string DisplayName, DateTimeOffset OccurredAt) : IDomainEvent;

/// <summary>Raised when a user successfully authenticates.</summary>
public sealed record UserSignedIn(Guid UserId, DateTimeOffset OccurredAt) : IDomainEvent;

/// <summary>Raised when a session is revoked, whether by logout, rotation or suspension.</summary>
public sealed record SessionRevoked(Guid SessionId, Guid UserId, DateTimeOffset OccurredAt) : IDomainEvent;
