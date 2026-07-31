using Asap.Shared.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Asap.Infrastructure.Messaging;

/// <summary>Configuration-driven transport selection for <see cref="IMessageBus"/>.</summary>
public static class MessagingSetup
{
    public const string HealthCheckName = "messaging";

    public static IServiceCollection AddPlatformMessaging(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<MessagingOptions>(configuration.GetSection(MessagingOptions.SectionName));
        var options = configuration.GetSection(MessagingOptions.SectionName).Get<MessagingOptions>() ?? new MessagingOptions();

        services.TryAddSingleton<IPayloadSerializer, Caching.JsonPayloadSerializer>();
        services.AddSingleton<RabbitMqConnectionProvider>();

        if (options.Transport == MessageTransport.RabbitMq && !string.IsNullOrWhiteSpace(options.ConnectionString))
        {
            services.AddSingleton<IMessageBus, RabbitMqMessageBus>();
        }
        else
        {
            services.AddSingleton<IMessageBus, InMemoryMessageBus>();
        }

        services.AddHealthChecks().AddCheck<MessagingHealthCheck>(
            HealthCheckName,
            failureStatus: HealthStatus.Degraded,
            tags: ["ready", "infrastructure"]);

        return services;
    }
}
