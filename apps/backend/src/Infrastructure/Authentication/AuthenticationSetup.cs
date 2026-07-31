using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace Asap.Infrastructure.Authentication;

/// <summary>
/// Registers the authentication and authorization scaffolding. No user store, no login endpoint and
/// no role policy exists — those belong to Volume 3.
/// </summary>
internal static class AuthenticationSetup
{
    public static IServiceCollection AddPlatformAuthentication(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        var options = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(bearer =>
            {
                bearer.Authority = options.Authority;
                bearer.RequireHttpsMetadata = options.Enabled;
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = options.Enabled,
                    ValidateAudience = options.Enabled,
                    ValidateLifetime = options.Enabled,
                    ValidateIssuerSigningKey = options.Enabled,
                    ValidIssuer = options.Issuer,
                    ValidAudience = options.Audience,
                    ClockSkew = TimeSpan.FromSeconds(options.ClockSkewSeconds),
                    NameClaimType = Shared.Abstractions.AsapClaimTypes.DisplayName,
                    RoleClaimType = Shared.Abstractions.AsapClaimTypes.Role,
                };
            });

        // Fallback policy stays open in Volume 2: infrastructure endpoints must remain reachable
        // and no business endpoint exists to protect yet.
        services.AddAuthorization();

        return services;
    }
}
