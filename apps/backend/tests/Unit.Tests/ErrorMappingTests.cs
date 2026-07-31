using Asap.Api.Http;
using Asap.Shared.Results;
using Xunit;

namespace Asap.Unit.Tests;

public sealed class ErrorMappingTests
{
    [Theory]
    [InlineData(ErrorCode.ValidationFailed, 400)]
    [InlineData(ErrorCode.Unauthorized, 401)]
    [InlineData(ErrorCode.Forbidden, 403)]
    [InlineData(ErrorCode.NotFound, 404)]
    [InlineData(ErrorCode.Conflict, 409)]
    [InlineData(ErrorCode.RateLimited, 429)]
    [InlineData(ErrorCode.DependencyFailure, 502)]
    [InlineData(ErrorCode.InternalError, 500)]
    public void Maps_Every_Error_Code_To_A_Status(ErrorCode code, int expected) =>
        Assert.Equal(expected, ErrorMapping.ToStatusCode(code));

    [Fact]
    public void ProblemDetails_Carries_Code_And_Field_Errors()
    {
        var error = Error.Validation(
            "invalid",
            new Dictionary<string, string[]> { ["name"] = ["required"] });

        var problem = ErrorMapping.ToProblemDetails(error, "/api/v1/thing", "trace-1");

        Assert.Equal(400, problem.Status);
        Assert.Equal("validation_failed", problem.Extensions["code"]);
        Assert.Equal("trace-1", problem.Extensions["traceId"]);
        Assert.True(problem.Extensions.ContainsKey("errors"));
    }
}
