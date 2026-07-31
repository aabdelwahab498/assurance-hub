namespace Asap.Modules.Identity.Infrastructure;

/// <summary>
/// Identity runtime configuration. The signing key is never defaulted: when signing is enabled the
/// key must arrive from configuration or the environment, so no build can ship a known secret.
/// </summary>
public sealed class IdentityOptions
{
    public const string SectionName = "Asap:Identity";

    public string Issuer { get; init; } = "https://identity.asap.local";

    public string Audience { get; init; } = "asap-api";

    /// <summary>HMAC-SHA256 signing key. Must be at least 32 bytes. Supply via secrets, never source.</summary>
    public string? SigningKey { get; init; }

    public int AccessTokenMinutes { get; init; } = 15;

    public int RefreshTokenDays { get; init; } = 14;

    /// <summary>PBKDF2 iteration count. Raise over time; existing hashes carry their own count.</summary>
    public int PasswordIterations { get; init; } = 210_000;
}
