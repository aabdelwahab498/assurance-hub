using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace Asap.Infrastructure.Observability;

/// <summary>
/// OpenTelemetry composition: tracing, metrics and log correlation for the API host.
/// Development exports to the console; a collector endpoint switches on the OTLP exporter.
/// </summary>
public static class ObservabilitySetup
{
    public static IServiceCollection AddPlatformObservability(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<TelemetryOptions>(configuration.GetSection(TelemetryOptions.SectionName));
        var options = configuration.GetSection(TelemetryOptions.SectionName).Get<TelemetryOptions>() ?? new TelemetryOptions();

        if (!options.Enabled)
        {
            return services;
        }

        services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService(
                serviceName: options.ServiceName,
                serviceNamespace: options.ServiceNamespace,
                serviceVersion: options.ServiceVersion))
            .WithTracing(tracing =>
            {
                tracing
                    .SetSampler(new ParentBasedSampler(new TraceIdRatioBasedSampler(options.TraceSamplingRatio)))
                    .AddSource(PlatformTelemetry.ActivitySourceName)
                    .AddAspNetCoreInstrumentation(instrumentation =>
                        instrumentation.Filter = context => !context.Request.Path.StartsWithSegments("/health"))
                    .AddHttpClientInstrumentation();

                if (options.ConsoleExporter)
                {
                    tracing.AddConsoleExporter();
                }

                if (!string.IsNullOrWhiteSpace(options.OtlpEndpoint))
                {
                    tracing.AddOtlpExporter(exporter => exporter.Endpoint = new Uri(options.OtlpEndpoint));
                }
            })
            .WithMetrics(metrics =>
            {
                metrics
                    .AddMeter(PlatformTelemetry.MeterName)
                    .AddAspNetCoreInstrumentation()
                    .AddHttpClientInstrumentation()
                    .AddRuntimeInstrumentation();

                if (!string.IsNullOrWhiteSpace(options.OtlpEndpoint))
                {
                    metrics.AddOtlpExporter(exporter => exporter.Endpoint = new Uri(options.OtlpEndpoint));
                }
            });

        return services;
    }

    /// <summary>Attaches OpenTelemetry logging so every log record carries the active trace and span id.</summary>
    public static ILoggingBuilder AddPlatformOpenTelemetryLogging(this ILoggingBuilder logging, IConfiguration configuration)
    {
        var options = configuration.GetSection(TelemetryOptions.SectionName).Get<TelemetryOptions>() ?? new TelemetryOptions();
        if (!options.Enabled)
        {
            return logging;
        }

        logging.AddOpenTelemetry(telemetry =>
        {
            telemetry.IncludeScopes = true;
            telemetry.IncludeFormattedMessage = true;
            telemetry.ParseStateValues = true;
            telemetry.SetResourceBuilder(ResourceBuilder.CreateDefault().AddService(
                serviceName: options.ServiceName,
                serviceNamespace: options.ServiceNamespace,
                serviceVersion: options.ServiceVersion));

            if (!string.IsNullOrWhiteSpace(options.OtlpEndpoint))
            {
                telemetry.AddOtlpExporter(exporter => exporter.Endpoint = new Uri(options.OtlpEndpoint));
            }
        });

        return logging;
    }
}
