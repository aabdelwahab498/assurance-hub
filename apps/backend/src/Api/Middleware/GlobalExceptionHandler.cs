using Asap.Api.Http;
using Asap.Shared.Abstractions;
using Asap.Shared.Exceptions;
using Asap.Shared.Results;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;

namespace Asap.Api.Middleware;

/// <summary>
/// Terminal safety net. Converts any unhandled exception into the canonical ProblemDetails contract
/// and never leaks a stack trace outside Development.
/// </summary>
public sealed class GlobalExceptionHandler(
    IAppLogger<GlobalExceptionHandler> logger,
    IHostEnvironmentAccessor environment) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var error = exception switch
        {
            AsapException asap => asap.Error,
            OperationCanceledException => new Error(ErrorCode.RateLimited, "The request was cancelled."),
            _ => Error.Internal("An unexpected error occurred."),
        };

        logger.Error(exception, "unhandled exception on {Path}", httpContext.Request.Path.Value);

        var traceId = System.Diagnostics.Activity.Current?.TraceId.ToString() ?? httpContext.TraceIdentifier;
        var problem = ErrorMapping.ToProblemDetails(error, httpContext.Request.Path.Value, traceId);

        if (environment.IsDevelopment)
        {
            problem.Extensions["exception"] = exception.ToString();
        }

        httpContext.Response.StatusCode = problem.Status ?? StatusCodes.Status500InternalServerError;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }
}

/// <summary>Tiny seam so the handler stays testable without referencing the hosting environment directly.</summary>
public interface IHostEnvironmentAccessor
{
    bool IsDevelopment { get; }
}
