using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Caching;

/// <summary>Readiness probe for Redis. Reports healthy when the memory provider is selected.</summary>
internal sealed class CacheHealthCheck(
    RedisConnectionProvider connections,
    IOptions<CacheOptions> options) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        var settings = options.Value;
        if (settings.Provider != CacheProvider.Redis || !connections.IsConfigured)
        {
            return HealthCheckResult.Healthy("in-memory cache provider");
        }

        try
        {
            var multiplexer = await connections.GetAsync(cancellationToken).ConfigureAwait(false);
            var latency = await multiplexer.GetDatabase().PingAsync().ConfigureAwait(false);
            return multiplexer.IsConnected
                ? HealthCheckResult.Healthy($"redis reachable ({latency.TotalMilliseconds:F1} ms)")
                : new HealthCheckResult(context.Registration.FailureStatus, "redis not connected");
        }
        catch (Exception exception)
        {
            return new HealthCheckResult(context.Registration.FailureStatus, "redis probe failed", exception);
        }
    }
}
