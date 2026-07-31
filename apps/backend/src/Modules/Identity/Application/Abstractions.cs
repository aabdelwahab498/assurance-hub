using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application;

/// <summary>
/// Aggregate-specific persistence port for <see cref="User"/>. Deliberately NOT a generic
/// repository: only the lookups the identity use cases need are exposed.
/// </summary>
public interface IUserStore
{
    Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<User?> FindByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default);

    Task<bool> EmailExistsAsync(string normalizedEmail, CancellationToken cancellationToken = default);

    Task AddAsync(User user, CancellationToken cancellationToken = default);
}

/// <summary>Aggregate-specific persistence port for <see cref="UserSession"/>.</summary>
public interface ISessionStore
{
    Task<UserSession?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<UserSession?> FindByRefreshTokenHashAsync(string refreshTokenHash, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserSession>> ListForUserAsync(Guid userId, CancellationToken cancellationToken = default);

    Task AddAsync(UserSession session, CancellationToken cancellationToken = default);
}

/// <summary>
/// Credential hashing port. Volume 3.1 provides hashing and verification only — password policies
/// (length, rotation, breach checks) are explicitly out of scope.
/// </summary>
public interface IPasswordHasher
{
    string Hash(string password);

    bool Verify(string password, string passwordHash);
}

/// <summary>An issued bearer token and the instant it stops being valid.</summary>
public sealed record IssuedToken(string Value, DateTimeOffset ExpiresAt);

/// <summary>The identity carried by a validated access token.</summary>
public sealed record TokenPrincipal(Guid UserId, string Email, string DisplayName, DateTimeOffset ExpiresAt);

/// <summary>
/// Token port. Access tokens are signed and stateless; refresh tokens are opaque random secrets
/// whose hash is the only thing ever persisted.
/// </summary>
public interface ITokenService
{
    IssuedToken IssueAccessToken(User user);

    /// <summary>Generates a cryptographically random opaque refresh secret.</summary>
    string CreateRefreshToken();

    /// <summary>One-way hash used as the session lookup key.</summary>
    string HashRefreshToken(string refreshToken);

    /// <summary>Validates signature, issuer, audience and lifetime, then maps the claims.</summary>
    Result<TokenPrincipal> ValidateAccessToken(string accessToken);

    TimeSpan RefreshTokenLifetime { get; }
}

/// <summary>Projection helpers shared by every identity handler.</summary>
public static class IdentityProjections
{
    public static UserDto ToDto(this User user) => new(
        user.Id,
        user.Email,
        user.DisplayName,
        user.Status.ToString(),
        user.CreatedAt,
        user.LastLoginAt);

    public static SessionDto ToDto(this UserSession session, DateTimeOffset now) => new(
        session.Id,
        session.UserId,
        session.CreatedAt,
        session.ExpiresAt,
        session.RevokedAt,
        session.IsActive(now),
        session.UserAgent);
}
