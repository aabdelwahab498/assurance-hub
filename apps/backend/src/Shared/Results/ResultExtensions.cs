namespace Asap.Shared.Results;

/// <summary>Functional helpers so call sites never branch on <c>IsSuccess</c> by hand.</summary>
public static class ResultExtensions
{
    public static Result<TOut> Map<TIn, TOut>(this Result<TIn> result, Func<TIn, TOut> map) =>
        result.IsSuccess ? Result<TOut>.Success(map(result.Value)) : Result<TOut>.Failure(result.Error!);

    public static async Task<Result<TOut>> MapAsync<TIn, TOut>(
        this Task<Result<TIn>> resultTask,
        Func<TIn, TOut> map)
    {
        var result = await resultTask;
        return result.Map(map);
    }

    public static Result<TValue> Ensure<TValue>(this Result<TValue> result, Func<TValue, bool> predicate, Error error) =>
        result.IsFailure || predicate(result.Value) ? result : Result<TValue>.Failure(error);
}
