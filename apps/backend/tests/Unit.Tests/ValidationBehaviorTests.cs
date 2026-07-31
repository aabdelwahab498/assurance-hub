using Asap.Application.Abstractions;
using Asap.Application.Behaviors;
using Asap.Application.Validation;
using Asap.Shared.Results;
using Asap.Shared.Validation;
using Xunit;

namespace Asap.Unit.Tests;

public sealed class ValidationBehaviorTests
{
    private sealed record Request(string Name);

    private sealed class AlwaysFails : IValidator<Request>
    {
        public ValueTask<Result> ValidateAsync(Request instance, CancellationToken cancellationToken = default) =>
            ValueTask.FromResult(new ValidationFailures().Add("name", "required").ToResult());
    }

    [Fact]
    public async Task Short_Circuits_When_A_Validator_Fails()
    {
        var behavior = new ValidationBehavior<Request, string>([new AlwaysFails()]);
        var handlerRan = false;

        var result = await behavior.HandleAsync(
            new Request(""),
            _ =>
            {
                handlerRan = true;
                return Task.FromResult(Result<string>.Success("ok"));
            });

        Assert.False(handlerRan);
        Assert.True(result.IsFailure);
        Assert.Equal(ErrorCode.ValidationFailed, result.Error!.Code);
        Assert.True(result.Error.Details!.ContainsKey("name"));
    }

    [Fact]
    public async Task Invokes_Handler_When_No_Validator_Is_Registered()
    {
        var behavior = new ValidationBehavior<Request, string>([]);
        var result = await behavior.HandleAsync(new Request("ok"), _ => Task.FromResult(Result<string>.Success("done")));

        Assert.True(result.IsSuccess);
        Assert.Equal("done", result.Value);
    }
}
