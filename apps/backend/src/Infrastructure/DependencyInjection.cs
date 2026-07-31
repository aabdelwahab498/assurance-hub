using Asap.Infrastructure.Authentication;
using Asap.Infrastructure.Caching;
using Asap.Infrastructure.Configuration;
using Asap.Infrastructure.Logging;
using Asap.Infrastructure.Messaging;
using Asap.Infrastructure.Observability;
using Asap.Infrastructure.Persistence;
using Asap.Infrastructure.Time;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Asap.Infrastructure;

/// <summary>
/// Composition root for adapters. Volume 2.1 wired the runtime primitives (clock, logging,
/// configuration, claims contexts, authentication). Volume 2.2 adds the infrastructure runtime:
/// PostgreSQL, cache, message broker, telemetry and their readiness probes.
/// No entity, repository or business adapter exists.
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

        services.AddHealthChecks().AddCheck(
            "application",
            () => HealthCheckResult.Healthy("host running"),
            tags: ["ready", "live"]);

        services.AddPlatformPersistence(configuration);
        services.AddPlatformCaching(configuration);
        services.AddPlatformMessaging(configuration);
        services.AddPlatformObservability(configuration);

        return services;
    }
}
