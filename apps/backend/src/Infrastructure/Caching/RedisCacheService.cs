using Asap.Shared.Abstractions;
using Microsoft.Extensions.Options;
using StackExchange.Redis;

namespace Asap.Infrastructure.Caching;

/// <summary>Lazily establishes and shares the multiplexer so the app boots even when Redis is down.</summary>
internal sealed class RedisConnectionProvider(IOptions<CacheOptions> options) : IAsyncDisposable
{
    private readonly CacheOptions _options = options.Value;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private IConnectionMultiplexer? _multiplexer;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_options.ConnectionString);

    public async Task<IConnectionMultiplexer> GetAsync(CancellationToken cancellationToken = default)
    {
        if (_multiplexer is { IsConnected: true })
        {
            return _multiplexer;
        }

        await _gate.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            if (_multiplexer is null || !_multiplexer.IsConnected)
            {
                var configuration = ConfigurationOptions.Parse(_options.ConnectionString);
                configuration.AbortOnConnectFail = false;
                configuration.ConnectTimeout = _options.ConnectTimeoutMilliseconds;
                _multiplexer = await ConnectionMultiplexer.ConnectAsync(configuration).ConfigureAwait(false);
            }

            return _multiplexer;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_multiplexer is not null)
        {
            await _multiplexer.DisposeAsync().ConfigureAwait(false);
        }

        _gate.Dispose();
    }
}

/// <summary>Distributed cache adapter. Selected when <c>Asap:Cache:Provider</c> is <c>Redis</c>.</summary>
internal sealed class RedisCacheService(
    RedisConnectionProvider connections,
    IPayloadSerializer serializer,
    IOptions<CacheOptions> options) : ICacheService
{
    private readonly CacheOptions _options = options.Value;

    private RedisKey Key(string key) => $"{_options.KeyPrefix}:{key}";

    private async Task<IDatabase> DatabaseAsync(CancellationToken cancellationToken) =>
        (await connections.GetAsync(cancellationToken).ConfigureAwait(false)).GetDatabase();

    public async ValueTask<TValue?> GetAsync<TValue>(string key, CancellationToken cancellationToken = default)
    {
        var database = await DatabaseAsync(cancellationToken).ConfigureAwait(false);
        var value = await database.StringGetAsync(Key(key)).ConfigureAwait(false);
        return value.HasValue ? serializer.Deserialize<TValue>(value!) : default;
    }

    public async ValueTask SetAsync<TValue>(string key, TValue value, CacheEntryOptions? options = null, CancellationToken cancellationToken = default)
    {
        var database = await DatabaseAsync(cancellationToken).ConfigureAwait(false);
        var effective = options ?? new CacheEntryOptions(TimeSpan.FromSeconds(_options.DefaultExpirationSeconds));

        // Redis has no native sliding expiration; the sliding window is expressed as a TTL refresh.
        var ttl = effective.AbsoluteExpiration ?? effective.SlidingExpiration;
        await database.StringSetAsync(Key(key), serializer.Serialize(value), ttl).ConfigureAwait(false);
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

    public async ValueTask<bool> ExistsAsync(string key, CancellationToken cancellationToken = default)
    {
        var database = await DatabaseAsync(cancellationToken).ConfigureAwait(false);
        return await database.KeyExistsAsync(Key(key)).ConfigureAwait(false);
    }

    public async ValueTask RemoveAsync(string key, CancellationToken cancellationToken = default)
    {
        var database = await DatabaseAsync(cancellationToken).ConfigureAwait(false);
        await database.KeyDeleteAsync(Key(key)).ConfigureAwait(false);
    }
}
