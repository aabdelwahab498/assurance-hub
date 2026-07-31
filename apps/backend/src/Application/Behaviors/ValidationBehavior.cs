using Asap.Application.Abstractions;
using Asap.Shared.Results;
using Asap.Shared.Validation;

namespace Asap.Application.Behaviors;

/// <summary>
/// Runs every registered validator for the request before the handler executes and converts the
/// first failure into a <see cref="ErrorCode.ValidationFailed"/> result. No business rules live here.
/// </summary>
public sealed class ValidationBehavior<TRequest, TResponse>(IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest, TResponse>
{
    public async Task<Result<TResponse>> HandleAsync(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken = default)
    {
        foreach (var validator in validators)
        {
            var result = await validator.ValidateAsync(request, cancellationToken);
            if (result.IsFailure)
            {
                return Result<TResponse>.Failure(result.Error!);
            }
        }

        return await next(cancellationToken);
    }
}
