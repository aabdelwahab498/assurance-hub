namespace Asap.Infrastructure.Caching;

/// <summary>Which cache adapter the composition root selects.</summary>
public enum CacheProvider
{
    Memory = 0,
    Redis = 1,
}

/// <summary>Non-secret cache settings bound from <c>Asap:Cache</c>.</summary>
public sealed class CacheOptions
{
    public const string SectionName = "Asap:Cache";

    public CacheProvider Provider { get; init; } = CacheProvider.Memory;

    /// <summary>StackExchange.Redis configuration string, supplied by the environment.</summary>
    public string ConnectionString { get; init; } = string.Empty;

    /// <summary>Prefix applied to every key so multiple environments can share one Redis instance.</summary>
    public string KeyPrefix { get; init; } = "asap";

    public int DefaultExpirationSeconds { get; init; } = 300;

    public int ConnectTimeoutMilliseconds { get; init; } = 2000;
}
