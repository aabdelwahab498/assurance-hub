using Asap.Shared.Results;

namespace Asap.Shared.Validation;

/// <summary>Validation abstraction. Keeps the Application layer free of any validation library.</summary>
public interface IValidator<in T>
{
    ValueTask<Result> ValidateAsync(T instance, CancellationToken cancellationToken = default);
}
