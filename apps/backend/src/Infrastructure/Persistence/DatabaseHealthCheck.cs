using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Persistence;

/// <summary>
/// Readiness probe for PostgreSQL. Disabled infrastructure reports <see cref="HealthStatus.Healthy"/>
/// with a "disabled" note so a developer machine without Docker is never reported as broken.
/// </summary>
internal sealed class DatabaseHealthCheck(PlatformDbContext context, IOptions<DatabaseOptions> options) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context_, CancellationToken cancellationToken = default)
    {
        var settings = options.Value;
        if (!settings.Enabled || string.IsNullOrWhiteSpace(settings.ConnectionString))
        {
            return HealthCheckResult.Healthy("database disabled for this environment");
        }

        try
        {
            var canConnect = await context.Database.CanConnectAsync(cancellationToken).ConfigureAwait(false);
            return canConnect
                ? HealthCheckResult.Healthy("postgres reachable")
                : new HealthCheckResult(context_.Registration.FailureStatus, "postgres unreachable");
        }
        catch (Exception exception)
        {
            return new HealthCheckResult(context_.Registration.FailureStatus, "postgres probe failed", exception);
        }
    }
}
