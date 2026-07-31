namespace Asap.Modules.Identity.Contracts;

/// <summary>Public projection of a user. Never carries credential material.</summary>
public sealed record UserDto(
    Guid Id,
    string Email,
    string DisplayName,
    string Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset? LastLoginAt);

/// <summary>Public projection of a refresh session. Never carries the refresh token or its hash.</summary>
public sealed record SessionDto(
    Guid Id,
    Guid UserId,
    DateTimeOffset CreatedAt,
    DateTimeOffset ExpiresAt,
    DateTimeOffset? RevokedAt,
    bool IsActive,
    string? UserAgent);

/// <summary>The token pair returned by login and refresh.</summary>
public sealed record TokenPairDto(
    string AccessToken,
    DateTimeOffset AccessTokenExpiresAt,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAt,
    string TokenType = "Bearer");

/// <summary>Successful authentication: who signed in, and with which tokens.</summary>
public sealed record AuthenticationResultDto(UserDto User, Guid SessionId, TokenPairDto Tokens);
