namespace Asap.Infrastructure.Authentication;

/// <summary>
/// JWT bearer configuration for the API. From Volume 3.1 the Identity module issues the tokens this
/// scheme validates, so <see cref="SigningKey"/> must match <c>Asap:Identity:SigningKey</c>.
/// </summary>
public sealed class JwtOptions
{
    public const string SectionName = "Asap:Authentication:Jwt";

    /// <summary>When false (the default) the scheme is registered but never rejects a request.</summary>
    public bool Enabled { get; init; }

    public string Issuer { get; init; } = "https://identity.asap.local";

    public string Audience { get; init; } = "asap-api";

    /// <summary>Discovery document when an external identity provider is used. Never a secret.</summary>
    public string? Authority { get; init; }

    /// <summary>
    /// Symmetric signing key for locally issued tokens. Supplied through environment configuration or
    /// a secret store only; a build must never ship a real key.
    /// </summary>
    public string? SigningKey { get; init; }

    public int ClockSkewSeconds { get; init; } = 30;
}
