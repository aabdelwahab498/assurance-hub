using Asap.Shared.Results;

namespace Asap.Application.Abstractions;

/// <summary>Single entry point the API uses to execute a command; hides handler resolution.</summary>
public interface ICommandDispatcher
{
    Task<Result> SendAsync<TCommand>(TCommand command, CancellationToken cancellationToken = default)
        where TCommand : ICommand;

    Task<Result<TResponse>> SendAsync<TCommand, TResponse>(TCommand command, CancellationToken cancellationToken = default)
        where TCommand : ICommand<TResponse>;
}

/// <summary>Single entry point the API uses to execute a query.</summary>
public interface IQueryDispatcher
{
    Task<Result<TResponse>> QueryAsync<TQuery, TResponse>(TQuery query, CancellationToken cancellationToken = default)
        where TQuery : IQuery<TResponse>;
}

/// <summary>Marker for coarse-grained application services that orchestrate several use cases.</summary>
public interface IApplicationService;
