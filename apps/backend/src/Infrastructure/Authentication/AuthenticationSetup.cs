using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace Asap.Infrastructure.Authentication;

/// <summary>
/// Registers the authentication and authorization scaffolding. Tokens are issued by the Identity
/// module; this layer only validates them and projects the principal onto the platform contexts.
/// </summary>
internal static class AuthenticationSetup
{
    public static IServiceCollection AddPlatformAuthentication(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        var options = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();

        var signingKey = string.IsNullOrWhiteSpace(options.SigningKey)
            ? null
            : new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SigningKey));

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(bearer =>
            {
                bearer.Authority = options.Authority;
                bearer.RequireHttpsMetadata = options.Enabled && options.Authority is not null;
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = options.Enabled,
                    ValidateAudience = options.Enabled,
                    ValidateLifetime = options.Enabled,
                    ValidateIssuerSigningKey = options.Enabled && signingKey is not null,
                    IssuerSigningKey = signingKey,
                    ValidIssuer = options.Issuer,
                    ValidAudience = options.Audience,
                    ClockSkew = TimeSpan.FromSeconds(options.ClockSkewSeconds),
                    NameClaimType = Shared.Abstractions.AsapClaimTypes.DisplayName,
                    RoleClaimType = Shared.Abstractions.AsapClaimTypes.Role,
                };
            });

        // The fallback policy stays open: health and OpenAPI must remain reachable, and each
        // endpoint opts into RequireAuthorization explicitly.
        services.AddAuthorization();

        return services;
    }
}
