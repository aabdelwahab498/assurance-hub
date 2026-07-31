using Asap.Shared.Results;
using Asap.Shared.TestKit;
using Xunit;

namespace Asap.Unit.Tests;

public sealed class ResultTests : UnitTestBase
{
    [Fact]
    public void Success_Carries_Value()
    {
        var result = Result<int>.Success(42);
        Assert.True(result.IsSuccess);
        Assert.Equal(42, result.Value);
    }

    [Fact]
    public void Failure_Reading_Value_Throws()
    {
        var result = Result<int>.Failure(Error.NotFound("missing"));
        Assert.True(result.IsFailure);
        Assert.Throws<InvalidOperationException>(() => result.Value);
    }

    [Fact]
    public void Map_Propagates_Error()
    {
        var mapped = Result<int>.Failure(Error.Conflict("nope")).Map(value => value.ToString());
        Assert.True(mapped.IsFailure);
        Assert.Equal(ErrorCode.Conflict, mapped.Error!.Code);
    }
}
