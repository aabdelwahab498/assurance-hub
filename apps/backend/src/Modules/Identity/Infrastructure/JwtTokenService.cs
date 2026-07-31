using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Asap.Modules.Identity.Application;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Asap.Modules.Identity.Infrastructure;

/// <summary>
/// JWT access tokens signed with HMAC-SHA256, plus opaque refresh secrets. Refresh tokens are
/// 256 bits of CSPRNG output and are only ever persisted as a SHA-256 hash.
/// </summary>
internal sealed class JwtTokenService : ITokenService
{
    private readonly IdentityOptions _options;
    private readonly IClock _clock;
    private readonly SigningCredentials _credentials;
    private readonly TokenValidationParameters _validation;
    private readonly JsonWebTokenHandler _handler = new();

    public JwtTokenService(IdentityOptions options, IClock clock)
    {
        _options = options;
        _clock = clock;

        if (string.IsNullOrWhiteSpace(options.SigningKey) || Encoding.UTF8.GetByteCount(options.SigningKey) < 32)
        {
            throw new InvalidOperationException(
                $"'{IdentityOptions.SectionName}:SigningKey' must be configured with at least 32 bytes. "
                + "Supply it through environment configuration or a secret store; it is never defaulted.");
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SigningKey));
        _credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        _validation = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = options.Issuer,
            ValidAudience = options.Audience,
            IssuerSigningKey = key,
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = AsapClaimTypes.DisplayName,
            RoleClaimType = AsapClaimTypes.Role,
        };
    }

    public TimeSpan RefreshTokenLifetime => TimeSpan.FromDays(Math.Max(1, _options.RefreshTokenDays));

    public IssuedToken IssueAccessToken(User user)
    {
        var now = _clock.UtcNow;
        var expiresAt = now.AddMinutes(Math.Max(1, _options.AccessTokenMinutes));

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = _options.Issuer,
            Audience = _options.Audience,
            IssuedAt = now.UtcDateTime,
            NotBefore = now.UtcDateTime,
            Expires = expiresAt.UtcDateTime,
            SigningCredentials = _credentials,
            Claims = new Dictionary<string, object>
            {
                [JwtRegisteredClaimNames.Sub] = user.Id.ToString(),
                [JwtRegisteredClaimNames.Jti] = Guid.NewGuid().ToString(),
                [AsapClaimTypes.UserId] = user.Id.ToString(),
                [AsapClaimTypes.Email] = user.Email,
                [AsapClaimTypes.DisplayName] = user.DisplayName,
            },
        };

        return new IssuedToken(_handler.CreateToken(descriptor), expiresAt);
    }

    public string CreateRefreshToken() => Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(32));

    public string HashRefreshToken(string refreshToken) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken)));

    public Result<TokenPrincipal> ValidateAccessToken(string accessToken)
    {
        if (string.IsNullOrWhiteSpace(accessToken))
        {
            return IdentityErrors.NotAuthenticated();
        }

        var result = _handler.ValidateTokenAsync(accessToken, _validation).GetAwaiter().GetResult();
        if (!result.IsValid || result.ClaimsIdentity is not ClaimsIdentity identity)
        {
            return IdentityErrors.NotAuthenticated();
        }

        var userId = identity.FindFirst(AsapClaimTypes.UserId)?.Value;
        if (!Guid.TryParse(userId, out var id))
        {
            return IdentityErrors.NotAuthenticated();
        }

        var expires = result.SecurityToken?.ValidTo ?? DateTime.UtcNow;
        return new TokenPrincipal(
            id,
            identity.FindFirst(AsapClaimTypes.Email)?.Value ?? string.Empty,
            identity.FindFirst(AsapClaimTypes.DisplayName)?.Value ?? string.Empty,
            new DateTimeOffset(DateTime.SpecifyKind(expires, DateTimeKind.Utc)));
    }
}
