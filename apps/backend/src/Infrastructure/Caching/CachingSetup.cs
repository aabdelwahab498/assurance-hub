using Asap.Shared.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Asap.Infrastructure.Caching;

/// <summary>Configuration-driven cache provider selection. No business cache entry is registered.</summary>
public static class CachingSetup
{
    public const string HealthCheckName = "cache";

    public static IServiceCollection AddPlatformCaching(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<CacheOptions>(configuration.GetSection(CacheOptions.SectionName));
        var options = configuration.GetSection(CacheOptions.SectionName).Get<CacheOptions>() ?? new CacheOptions();

        services.TryAddSingleton<IPayloadSerializer, JsonPayloadSerializer>();
        services.AddMemoryCache();
        services.AddSingleton<RedisConnectionProvider>();

        if (options.Provider == CacheProvider.Redis && !string.IsNullOrWhiteSpace(options.ConnectionString))
        {
            services.AddSingleton<ICacheService, RedisCacheService>();
        }
        else
        {
            services.AddSingleton<ICacheService, MemoryCacheService>();
        }

        services.AddHealthChecks().AddCheck<CacheHealthCheck>(
            HealthCheckName,
            failureStatus: HealthStatus.Degraded,
            tags: ["ready", "infrastructure"]);

        return services;
    }
}
