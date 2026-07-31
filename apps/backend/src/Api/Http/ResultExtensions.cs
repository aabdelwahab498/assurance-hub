using Asap.Shared.Results;
using Microsoft.AspNetCore.Http;

namespace Asap.Api.Http;

/// <summary>
/// Response conventions. Endpoints added in later volumes return <c>Result</c> and convert it here,
/// so success and failure shapes stay identical across every module.
/// </summary>
public static class ResultHttpExtensions
{
    public static IResult ToHttpResult(this Result result, HttpContext context) =>
        result.IsSuccess ? Results.NoContent() : Problem(result.Error!, context);

    public static IResult ToHttpResult<TValue>(this Result<TValue> result, HttpContext context) =>
        result.IsSuccess ? Results.Ok(result.Value) : Problem(result.Error!, context);

    public static IResult ToCreatedResult<TValue>(this Result<TValue> result, HttpContext context, string location) =>
        result.IsSuccess ? Results.Created(location, result.Value) : Problem(result.Error!, context);

    private static IResult Problem(Error error, HttpContext context)
    {
        var problem = ErrorMapping.ToProblemDetails(
            error,
            context.Request.Path.Value,
            System.Diagnostics.Activity.Current?.TraceId.ToString() ?? context.TraceIdentifier);

        return Results.Problem(
            detail: problem.Detail,
            instance: problem.Instance,
            statusCode: problem.Status,
            title: problem.Title,
            type: problem.Type,
            extensions: problem.Extensions);
    }
}
