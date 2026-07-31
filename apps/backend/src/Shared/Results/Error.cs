namespace Asap.Shared.Results;

/// <summary>Canonical error codes. Mirrors packages/contracts/common/errors.ts.</summary>
public enum ErrorCode
{
    ValidationFailed,
    NotFound,
    Unauthorized,
    Forbidden,
    Conflict,
    RateLimited,
    InternalError,
    DependencyFailure
}

/// <summary>Immutable, transport-agnostic error descriptor.</summary>
public sealed record Error(ErrorCode Code, string Message, IReadOnlyDictionary<string, string[]>? Details = null)
{
    public static Error NotFound(string message) => new(ErrorCode.NotFound, message);
    public static Error Validation(string message, IReadOnlyDictionary<string, string[]>? details = null)
        => new(ErrorCode.ValidationFailed, message, details);
    public static Error Forbidden(string message) => new(ErrorCode.Forbidden, message);
    public static Error Conflict(string message) => new(ErrorCode.Conflict, message);
    public static Error Internal(string message) => new(ErrorCode.InternalError, message);
}
