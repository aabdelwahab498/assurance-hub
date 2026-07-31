using Asap.Shared.Results;

namespace Asap.Application.Abstractions;

/// <summary>Write intent. Mirrors packages/contracts/common/messaging.ts Command.</summary>
public interface ICommand;

public interface ICommand<TResponse>;

/// <summary>Read intent. Mirrors packages/contracts/common/messaging.ts Query.</summary>
public interface IQuery<TResponse>;

public interface ICommandHandler<in TCommand> where TCommand : ICommand
{
    Task<Result> HandleAsync(TCommand command, CancellationToken cancellationToken = default);
}

public interface ICommandHandler<in TCommand, TResponse> where TCommand : ICommand<TResponse>
{
    Task<Result<TResponse>> HandleAsync(TCommand command, CancellationToken cancellationToken = default);
}

public interface IQueryHandler<in TQuery, TResponse> where TQuery : IQuery<TResponse>
{
    Task<Result<TResponse>> HandleAsync(TQuery query, CancellationToken cancellationToken = default);
}

/// <summary>Transaction boundary abstraction. Implemented in Infrastructure.</summary>
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
