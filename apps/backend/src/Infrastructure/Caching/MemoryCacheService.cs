using Asap.Shared.Abstractions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Caching;

/// <summary>
/// Single-node cache adapter. Default for local development, tests and any deployment without Redis.
/// Values are serialized so behaviour matches the distributed adapter exactly.
/// </summary>
internal sealed class MemoryCacheService(IMemoryCache cache, IPayloadSerializer serializer, IOptions<CacheOptions> options)
    : ICacheService
{
    private readonly CacheOptions _options = options.Value;

    private string Key(string key) => $"{_options.KeyPrefix}:{key}";

    public ValueTask<TValue?> GetAsync<TValue>(string key, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return ValueTask.FromResult(cache.TryGetValue(Key(key), out string? payload) && payload is not null
            ? serializer.Deserialize<TValue>(payload)
            : default);
    }

    public ValueTask SetAsync<TValue>(string key, TValue value, CacheEntryOptions? options = null, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        cache.Set(Key(key), serializer.Serialize(value), Entry(options));
        return ValueTask.CompletedTask;
    }

    public async ValueTask<TValue> GetOrCreateAsync<TValue>(
        string key,
        Func<CancellationToken, Task<TValue>> factory,
        CacheEntryOptions? options = null,
        CancellationToken cancellationToken = default)
    {
        var existing = await GetAsync<TValue>(key, cancellationToken).ConfigureAwait(false);
        if (existing is not null)
        {
            return existing;
        }

        var created = await factory(cancellationToken).ConfigureAwait(false);
        await SetAsync(key, created, options, cancellationToken).ConfigureAwait(false);
        return created;
    }

    public ValueTask<bool> ExistsAsync(string key, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return ValueTask.FromResult(cache.TryGetValue(Key(key), out _));
    }

    public ValueTask RemoveAsync(string key, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        cache.Remove(Key(key));
        return ValueTask.CompletedTask;
    }

    private MemoryCacheEntryOptions Entry(CacheEntryOptions? options)
    {
        var effective = options ?? new CacheEntryOptions(TimeSpan.FromSeconds(_options.DefaultExpirationSeconds));
        return new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = effective.AbsoluteExpiration,
            SlidingExpiration = effective.SlidingExpiration,
        };
    }
}
