namespace Asap.Infrastructure.Authentication;

/// <summary>
/// JWT bearer configuration placeholder. Volume 2 wires the scheme but issues no tokens and
/// enforces no policy; the identity provider is introduced in Volume 3.
/// </summary>
public sealed class JwtOptions
{
    public const string SectionName = "Asap:Authentication:Jwt";

    /// <summary>When false (the default) the scheme is registered but never rejects a request.</summary>
    public bool Enabled { get; init; }

    public string Issuer { get; init; } = "https://identity.asap.local";

    public string Audience { get; init; } = "asap-api";

    /// <summary>Discovery document used once a real identity provider exists. Never a secret.</summary>
    public string? Authority { get; init; }

    public int ClockSkewSeconds { get; init; } = 30;
}
