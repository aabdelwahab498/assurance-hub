using Asap.Domain.Primitives;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Domain;

/// <summary>
/// A refresh session. The refresh token itself is never stored — only a hash of it — so a database
/// leak cannot be replayed against the token endpoint.
/// </summary>
public sealed class UserSession : Entity
{
    private UserSession(
        Guid id,
        Guid userId,
        string refreshTokenHash,
        DateTimeOffset createdAt,
        DateTimeOffset expiresAt)
        : base(id)
    {
        UserId = userId;
        RefreshTokenHash = refreshTokenHash;
        CreatedAt = createdAt;
        ExpiresAt = expiresAt;
    }

    public Guid UserId { get; }

    public string RefreshTokenHash { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public DateTimeOffset? RevokedAt { get; private set; }

    /// <summary>Non-sensitive client hint kept for session listing; never a credential.</summary>
    public string? UserAgent { get; private set; }

    public bool IsRevoked => RevokedAt is not null;

    public bool IsExpired(DateTimeOffset now) => now >= ExpiresAt;

    public bool IsActive(DateTimeOffset now) => !IsRevoked && !IsExpired(now);

    public static Result<UserSession> Issue(
        Guid userId,
        string refreshTokenHash,
        DateTimeOffset now,
        TimeSpan lifetime,
        string? userAgent = null)
    {
        if (string.IsNullOrWhiteSpace(refreshTokenHash))
        {
            return Error.Validation("A refresh token hash is required to open a session.");
        }

        if (lifetime <= TimeSpan.Zero)
        {
            return Error.Validation("Session lifetime must be positive.");
        }

        return new UserSession(Guid.NewGuid(), userId, refreshTokenHash, now, now.Add(lifetime))
        {
            UserAgent = Truncate(userAgent),
        };
    }

    /// <summary>Validates the session for a refresh attempt without mutating it.</summary>
    public Result EnsureActive(DateTimeOffset now) =>
        IsActive(now) ? Result.Success() : Result.Failure(IdentityErrors.SessionNotActive());

    /// <summary>Idempotent: revoking an already revoked session is not an error.</summary>
    public Result Revoke(DateTimeOffset now)
    {
        if (IsRevoked)
        {
            return Result.Success();
        }

        RevokedAt = now;
        Raise(new SessionRevoked(Id, UserId, now));
        return Result.Success();
    }

    /// <summary>Refresh-token rotation: the old secret stops working the moment a new one is issued.</summary>
    public Result Rotate(string refreshTokenHash, DateTimeOffset now, TimeSpan lifetime)
    {
        var active = EnsureActive(now);
        if (active.IsFailure)
        {
            return active;
        }

        if (string.IsNullOrWhiteSpace(refreshTokenHash))
        {
            return Result.Failure(Error.Validation("A refresh token hash is required to rotate a session."));
        }

        RefreshTokenHash = refreshTokenHash;
        ExpiresAt = now.Add(lifetime);
        return Result.Success();
    }

    private static string? Truncate(string? value) =>
        value is null ? null : value.Length <= 256 ? value : value[..256];
}
