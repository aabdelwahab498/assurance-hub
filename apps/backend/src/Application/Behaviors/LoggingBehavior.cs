using System.Diagnostics;
using Asap.Application.Abstractions;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Application.Behaviors;

/// <summary>Emits a structured start/stop log with elapsed milliseconds for every dispatched request.</summary>
public sealed class LoggingBehavior<TRequest, TResponse>(
    IAppLogger<LoggingBehavior<TRequest, TResponse>> logger,
    ICorrelationContext correlation)
    : IPipelineBehavior<TRequest, TResponse>
{
    public async Task<Result<TResponse>> HandleAsync(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken = default)
    {
        var name = typeof(TRequest).Name;
        var stopwatch = Stopwatch.StartNew();
        logger.Information("dispatch start {Request} correlation={CorrelationId}", name, correlation.CorrelationId);

        var result = await next(cancellationToken);

        stopwatch.Stop();
        if (result.IsSuccess)
        {
            logger.Information("dispatch ok {Request} in {Elapsed}ms", name, stopwatch.ElapsedMilliseconds);
        }
        else
        {
            logger.Warning(
                "dispatch failed {Request} in {Elapsed}ms code={Code}",
                name,
                stopwatch.ElapsedMilliseconds,
                result.Error!.Code);
        }

        return result;
    }
}
