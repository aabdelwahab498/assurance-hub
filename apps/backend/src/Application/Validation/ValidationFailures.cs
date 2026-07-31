using Asap.Shared.Results;

namespace Asap.Application.Validation;

/// <summary>Accumulates field-level failures and converts them into the canonical error contract.</summary>
public sealed class ValidationFailures
{
    private readonly Dictionary<string, List<string>> _failures = [];

    public bool HasFailures => _failures.Count > 0;

    public ValidationFailures Add(string field, string message)
    {
        if (!_failures.TryGetValue(field, out var messages))
        {
            messages = [];
            _failures[field] = messages;
        }

        messages.Add(message);
        return this;
    }

    public Result ToResult() =>
        HasFailures
            ? Result.Failure(Error.Validation(
                "One or more validation failures occurred.",
                _failures.ToDictionary(pair => pair.Key, pair => pair.Value.ToArray())))
            : Result.Success();
}
