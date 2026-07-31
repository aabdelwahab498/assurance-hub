using System.Diagnostics;
using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Http;

namespace Asap.Api.Middleware;

/// <summary>
/// Structured access log plus request timing. Emits one entry per request carrying method, path,
/// status, elapsed milliseconds and the correlation id, and returns the duration in a header.
/// </summary>
public sealed class RequestLoggingMiddleware(RequestDelegate next, IAppLogger<RequestLoggingMiddleware> logger)
{
    public const string DurationHeaderName = "x-response-time-ms";

    public async Task InvokeAsync(HttpContext context, ICorrelationContext correlation)
    {
        var stopwatch = Stopwatch.StartNew();

        context.Response.OnStarting(() =>
        {
            context.Response.Headers[DurationHeaderName] =
                stopwatch.Elapsed.TotalMilliseconds.ToString("F1", System.Globalization.CultureInfo.InvariantCulture);
            return Task.CompletedTask;
        });

        try
        {
            await next(context);
        }
        finally
        {
            stopwatch.Stop();
            logger.Information(
                "http {Method} {Path} -> {Status} in {Elapsed}ms correlation={CorrelationId} trace={TraceId}",
                context.Request.Method,
                context.Request.Path.Value,
                context.Response.StatusCode,
                stopwatch.ElapsedMilliseconds,
                correlation.CorrelationId,
                correlation.TraceId);
        }
    }
}
