using Asap.Infrastructure.Authentication;
using Asap.Infrastructure.Configuration;
using Asap.Infrastructure.Logging;
using Asap.Infrastructure.Time;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Infrastructure;

/// <summary>
/// Composition root for adapters. Volume 2 wires only runtime primitives: clock, logging,
/// configuration, claims-based contexts and the authentication scheme.
/// Database, cache, broker, storage and search adapters arrive in Volume 2.2.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddHttpContextAccessor();
        services.Configure<PlatformOptions>(configuration.GetSection(PlatformOptions.SectionName));

        services.AddSingleton<IClock, SystemClock>();
        services.AddSingleton(typeof(IAppLogger<>), typeof(AppLogger<>));
        services.AddSingleton(typeof(IConfigurationProvider<>), typeof(OptionsConfigurationProvider<>));

        services.AddScoped<ClaimsContext>();
        services.AddScoped<ICurrentUser>(sp => sp.GetRequiredService<ClaimsContext>());
        services.AddScoped<ITenantContext>(sp => sp.GetRequiredService<ClaimsContext>());
        services.AddScoped<IPermissionContext>(sp => sp.GetRequiredService<ClaimsContext>());

        services.AddPlatformAuthentication(configuration);
        services.AddHealthChecks();

        return services;
    }
}
