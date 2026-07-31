using Asap.Shared.Results;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Asap.Api.Http;

/// <summary>
/// Single translation point between the shared <see cref="Error"/> contract and HTTP.
/// Every failure that reaches a client passes through here, so the wire contract cannot diverge
/// from packages/contracts/common/errors.ts.
/// </summary>
public static class ErrorMapping
{
    public static int ToStatusCode(ErrorCode code) => code switch
    {
        ErrorCode.ValidationFailed => StatusCodes.Status400BadRequest,
        ErrorCode.Unauthorized => StatusCodes.Status401Unauthorized,
        ErrorCode.Forbidden => StatusCodes.Status403Forbidden,
        ErrorCode.NotFound => StatusCodes.Status404NotFound,
        ErrorCode.Conflict => StatusCodes.Status409Conflict,
        ErrorCode.RateLimited => StatusCodes.Status429TooManyRequests,
        ErrorCode.DependencyFailure => StatusCodes.Status502BadGateway,
        _ => StatusCodes.Status500InternalServerError,
    };

    public static string ToSlug(ErrorCode code) => code switch
    {
        ErrorCode.ValidationFailed => "validation_failed",
        ErrorCode.NotFound => "not_found",
        ErrorCode.Unauthorized => "unauthorized",
        ErrorCode.Forbidden => "forbidden",
        ErrorCode.Conflict => "conflict",
        ErrorCode.RateLimited => "rate_limited",
        ErrorCode.DependencyFailure => "dependency_failure",
        _ => "internal_error",
    };

    /// <summary>Builds an RFC 7807 payload extended with the platform error code and trace id.</summary>
    public static ProblemDetails ToProblemDetails(Error error, string? instance = null, string? traceId = null)
    {
        var status = ToStatusCode(error.Code);
        var problem = new ProblemDetails
        {
            Type = $"https://docs.asap.platform/errors/{ToSlug(error.Code)}",
            Title = ToSlug(error.Code),
            Status = status,
            Detail = error.Message,
            Instance = instance,
        };

        problem.Extensions["code"] = ToSlug(error.Code);
        if (traceId is not null)
        {
            problem.Extensions["traceId"] = traceId;
        }

        if (error.Details is { Count: > 0 })
        {
            problem.Extensions["errors"] = error.Details;
        }

        return problem;
    }
}
