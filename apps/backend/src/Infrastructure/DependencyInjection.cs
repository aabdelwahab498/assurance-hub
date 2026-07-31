using Asap.Shared.Abstractions;
using Asap.Infrastructure.Time;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Infrastructure;

/// <summary>
/// Composition root for adapters. Volume 1 registers only side-effect-free primitives.
/// Database, cache, broker, storage and search adapters are intentionally NOT wired yet.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        _ = configuration;
        services.AddSingleton<IClock, SystemClock>();
        services.AddHealthChecks();
        return services;
    }
}
