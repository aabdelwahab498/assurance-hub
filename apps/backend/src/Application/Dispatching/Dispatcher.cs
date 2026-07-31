using Asap.Application.Abstractions;
using Asap.Shared.Results;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Application.Dispatching;

/// <summary>
/// Container-backed dispatcher. Resolves the single handler registered for a request and wraps it in
/// the configured behaviour pipeline. Contains no business knowledge.
/// </summary>
internal sealed class Dispatcher(IServiceProvider provider) : ICommandDispatcher, IQueryDispatcher
{
    public async Task<Result> SendAsync<TCommand>(TCommand command, CancellationToken cancellationToken = default)
        where TCommand : ICommand
    {
        var handler = provider.GetService<ICommandHandler<TCommand>>()
            ?? throw new InvalidOperationException($"No handler registered for command {typeof(TCommand).Name}.");

        var wrapped = await RunPipelineAsync<TCommand, Unit>(
            command,
            async ct => (await handler.HandleAsync(command, ct)).Match(
                () => Result<Unit>.Success(Unit.Value),
                Result<Unit>.Failure),
            cancellationToken);

        return wrapped.IsSuccess ? Result.Success() : Result.Failure(wrapped.Error!);
    }

    public Task<Result<TResponse>> SendAsync<TCommand, TResponse>(
        TCommand command,
        CancellationToken cancellationToken = default)
        where TCommand : ICommand<TResponse>
    {
        var handler = provider.GetService<ICommandHandler<TCommand, TResponse>>()
            ?? throw new InvalidOperationException($"No handler registered for command {typeof(TCommand).Name}.");

        return RunPipelineAsync<TCommand, TResponse>(command, ct => handler.HandleAsync(command, ct), cancellationToken);
    }

    public Task<Result<TResponse>> QueryAsync<TQuery, TResponse>(
        TQuery query,
        CancellationToken cancellationToken = default)
        where TQuery : IQuery<TResponse>
    {
        var handler = provider.GetService<IQueryHandler<TQuery, TResponse>>()
            ?? throw new InvalidOperationException($"No handler registered for query {typeof(TQuery).Name}.");

        return RunPipelineAsync<TQuery, TResponse>(query, ct => handler.HandleAsync(query, ct), cancellationToken);
    }

    private Task<Result<TResponse>> RunPipelineAsync<TRequest, TResponse>(
        TRequest request,
        RequestHandlerDelegate<TResponse> terminal,
        CancellationToken cancellationToken)
    {
        var behaviors = provider.GetServices<IPipelineBehavior<TRequest, TResponse>>().Reverse().ToArray();
        var pipeline = behaviors.Aggregate(
            terminal,
            (next, behavior) => ct => behavior.HandleAsync(request, next, ct));

        return pipeline(cancellationToken);
    }
}

/// <summary>Void response placeholder so command and query pipelines share one implementation.</summary>
public readonly record struct Unit
{
    public static readonly Unit Value = new();
}
