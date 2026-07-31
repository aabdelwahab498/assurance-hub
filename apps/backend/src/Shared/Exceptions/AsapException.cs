using Asap.Shared.Results;

namespace Asap.Shared.Exceptions;

/// <summary>Base type for all platform exceptions. Reserved for unexpected/unrecoverable faults.</summary>
public abstract class AsapException : Exception
{
    protected AsapException(Error error, Exception? inner = null) : base(error.Message, inner) => Error = error;

    public Error Error { get; }
}

public sealed class ValidationException : AsapException
{
    public ValidationException(IReadOnlyDictionary<string, string[]> failures)
        : base(Results.Error.Validation("One or more validation failures occurred.", failures)) { }
}

public sealed class NotFoundException(string message) : AsapException(Results.Error.NotFound(message));

public sealed class ForbiddenException(string message) : AsapException(Results.Error.Forbidden(message));

public sealed class ConflictException(string message) : AsapException(Results.Error.Conflict(message));
