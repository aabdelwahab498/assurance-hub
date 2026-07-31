using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Asap.Api.Configuration;

/// <summary>
/// Wires only cross-cutting platform concerns: OpenAPI, problem details, correlation,
/// health probes and logging. Module endpoints are registered in later volumes.
/// </summary>
public static class ApiFoundation
{
    public static IServiceCollection AddApiFoundation(this IServiceCollection services, IConfiguration configuration)
    {
        _ = configuration;
        services.AddHttpContextAccessor();
        services.AddSingleton<Asap.Shared.Abstractions.ICorrelationContext, HttpCorrelationContext>();
        services.AddProblemDetails();
        services.AddOpenApi();
        services.AddEndpointsApiExplorer();
        return services;
    }

    public static IHostBuilder UseAsapLogging(this IHostBuilder host) =>
        host.ConfigureLogging(logging =>
        {
            logging.ClearProviders();
            logging.AddSimpleConsole(options => options.TimestampFormat = "u ");
        });

    public static WebApplication UseAsapPipeline(this WebApplication app)
    {
        app.UseMiddleware<CorrelationIdMiddleware>();
        app.UseExceptionHandler();
        app.UseStatusCodePages();
        return app;
    }

    /// <summary>Infrastructure probes and the OpenAPI document. Not business endpoints.</summary>
    public static WebApplication MapPlatformEndpoints(this WebApplication app)
    {
        app.MapOpenApi();
        app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
        app.MapHealthChecks("/health/ready");
        return app;
    }
}
