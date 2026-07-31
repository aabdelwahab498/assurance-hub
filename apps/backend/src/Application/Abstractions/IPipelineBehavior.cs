using Asap.Shared.Results;

namespace Asap.Application.Abstractions;

/// <summary>Delegate representing the remainder of the request pipeline.</summary>
public delegate Task<Result<TResponse>> RequestHandlerDelegate<TResponse>(CancellationToken cancellationToken);

/// <summary>
/// Cross-cutting concern wrapped around every handler (validation, logging, timing, transactions).
/// Behaviours execute in registration order, outermost first.
/// </summary>
public interface IPipelineBehavior<in TRequest, TResponse>
{
    Task<Result<TResponse>> HandleAsync(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken = default);
}
