using Asap.Api.Http;
using Asap.Api.Middleware;
using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Asap.Api.Configuration;

/// <summary>
/// Wires cross-cutting API concerns only: correlation, problem details, OpenAPI, health probes and
/// the middleware order. Business endpoints do not exist in Volume 2.
/// </summary>
public static class ApiFoundation
{
    public static IServiceCollection AddApiFoundation(this IServiceCollection services, IConfiguration configuration)
    {
        _ = configuration;

        services.AddScoped<ICorrelationContext, HttpCorrelationContext>();
        services.AddSingleton<IHostEnvironmentAccessor, HostEnvironmentAccessor>();
        services.AddExceptionHandler<GlobalExceptionHandler>();

        services.AddProblemDetails(options =>
            options.CustomizeProblemDetails = context =>
            {
                context.ProblemDetails.Instance ??= context.HttpContext.Request.Path.Value;
                context.ProblemDetails.Extensions["traceId"] =
                    System.Diagnostics.Activity.Current?.TraceId.ToString() ?? context.HttpContext.TraceIdentifier;
            });

        services.AddPlatformOpenApi();
        services.AddEndpointsApiExplorer();
        services.AddRouting(options => options.LowercaseUrls = true);

        return services;
    }

    public static IHostBuilder UseAsapLogging(this IHostBuilder host) =>
        host.ConfigureLogging(logging =>
        {
            logging.ClearProviders();
            logging.AddSimpleConsole(options =>
            {
                options.TimestampFormat = "u ";
                options.SingleLine = true;
            });
        });

    /// <summary>
    /// Pipeline order (fixed by contract):
    /// correlation -> security headers -> request logging/timing -> exception handling ->
    /// authentication -> authorization -> endpoint execution.
    /// </summary>
    public static WebApplication UseAsapPipeline(this WebApplication app)
    {
        app.UseMiddleware<CorrelationMiddleware>();
        app.UseMiddleware<SecurityHeadersMiddleware>();
        app.UseMiddleware<RequestLoggingMiddleware>();

        app.UseExceptionHandler();
        app.UseStatusCodePages();

        app.UseAuthentication();
        app.UseAuthorization();

        return app;
    }

    /// <summary>Infrastructure surface only: OpenAPI document and health probes.</summary>
    public static WebApplication MapPlatformEndpoints(this WebApplication app)
    {
        app.MapOpenApi("/openapi/{documentName}.json");
        app.MapPlatformHealth();
        return app;
    }
}

internal sealed class HostEnvironmentAccessor(IHostEnvironment environment) : IHostEnvironmentAccessor
{
    public bool IsDevelopment => environment.IsDevelopment();
}
