namespace Asap.Shared.Abstractions;

/// <summary>Provider-neutral cache entry policy. Both values are optional; null means "provider default".</summary>
public sealed record CacheEntryOptions(TimeSpan? AbsoluteExpiration = null, TimeSpan? SlidingExpiration = null)
{
    /// <summary>Conservative default used when a caller does not specify a policy.</summary>
    public static CacheEntryOptions Default { get; } = new(TimeSpan.FromMinutes(5));
}

/// <summary>
/// Serialization port for cache and message payloads. Keeps the Application layer free of any
/// serializer choice; the concrete implementation lives in Infrastructure.
/// </summary>
public interface IPayloadSerializer
{
    string Serialize<TValue>(TValue value);

    TValue? Deserialize<TValue>(string payload);
}

/// <summary>
/// Async caching port. Implemented by an in-memory adapter and a Redis adapter; provider selection is
/// configuration driven. No business cache key or policy exists at this stage.
/// </summary>
public interface ICacheService
{
    ValueTask<TValue?> GetAsync<TValue>(string key, CancellationToken cancellationToken = default);

    ValueTask SetAsync<TValue>(string key, TValue value, CacheEntryOptions? options = null, CancellationToken cancellationToken = default);

    ValueTask<TValue> GetOrCreateAsync<TValue>(
        string key,
        Func<CancellationToken, Task<TValue>> factory,
        CacheEntryOptions? options = null,
        CancellationToken cancellationToken = default);

    ValueTask<bool> ExistsAsync(string key, CancellationToken cancellationToken = default);

    ValueTask RemoveAsync(string key, CancellationToken cancellationToken = default);
}
