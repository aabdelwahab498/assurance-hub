using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Messaging;

/// <summary>Readiness probe for RabbitMQ. Healthy by definition when the in-memory transport is selected.</summary>
internal sealed class MessagingHealthCheck(
    RabbitMqConnectionProvider connections,
    IOptions<MessagingOptions> options) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        var settings = options.Value;
        if (settings.Transport != MessageTransport.RabbitMq || !connections.IsConfigured)
        {
            return HealthCheckResult.Healthy("in-memory message transport");
        }

        try
        {
            var connection = await connections.GetAsync(cancellationToken).ConfigureAwait(false);
            return connection.IsOpen
                ? HealthCheckResult.Healthy("rabbitmq reachable")
                : new HealthCheckResult(context.Registration.FailureStatus, "rabbitmq connection closed");
        }
        catch (Exception exception)
        {
            return new HealthCheckResult(context.Registration.FailureStatus, "rabbitmq probe failed", exception);
        }
    }
}
