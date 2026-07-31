using Asap.Infrastructure.Caching;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Xunit;

namespace Asap.Unit.Tests;

/// <summary>Behavioural contract every <see cref="ICacheService"/> adapter must satisfy.</summary>
public sealed class CacheServiceTests
{
    private static ICacheService CreateMemoryCache() => new MemoryCacheService(
        new MemoryCache(new MemoryCacheOptions()),
        new JsonPayloadSerializerProbe(),
        Options.Create(new CacheOptions { KeyPrefix = "test" }));

    private sealed record Payload(string Name, int Count);

    [Fact]
    public async Task Set_Then_Get_Round_Trips_The_Value()
    {
        var cache = CreateMemoryCache();
        await cache.SetAsync("k", new Payload("alpha", 3));

        var value = await cache.GetAsync<Payload>("k");

        Assert.Equal(new Payload("alpha", 3), value);
    }

    [Fact]
    public async Task Missing_Key_Returns_Default_And_Reports_Absent()
    {
        var cache = CreateMemoryCache();

        Assert.Null(await cache.GetAsync<Payload>("absent"));
        Assert.False(await cache.ExistsAsync("absent"));
    }

    [Fact]
    public async Task GetOrCreate_Invokes_The_Factory_Once()
    {
        var cache = CreateMemoryCache();
        var calls = 0;

        Task<Payload> Factory(CancellationToken _)
        {
            calls++;
            return Task.FromResult(new Payload("created", calls));
        }

        var first = await cache.GetOrCreateAsync("k", Factory);
        var second = await cache.GetOrCreateAsync("k", Factory);

        Assert.Equal(first, second);
        Assert.Equal(1, calls);
    }

    [Fact]
    public async Task Remove_Evicts_The_Entry()
    {
        var cache = CreateMemoryCache();
        await cache.SetAsync("k", new Payload("alpha", 1));

        await cache.RemoveAsync("k");

        Assert.False(await cache.ExistsAsync("k"));
    }

    [Fact]
    public async Task Expired_Entry_Is_Not_Returned()
    {
        var cache = CreateMemoryCache();
        await cache.SetAsync("k", new Payload("alpha", 1), new CacheEntryOptions(TimeSpan.FromMilliseconds(1)));

        await Task.Delay(30);

        Assert.Null(await cache.GetAsync<Payload>("k"));
    }

    /// <summary>The production serializer is internal to Infrastructure; this mirrors its contract.</summary>
    private sealed class JsonPayloadSerializerProbe : IPayloadSerializer
    {
        public string Serialize<TValue>(TValue value) => System.Text.Json.JsonSerializer.Serialize(value);

        public TValue? Deserialize<TValue>(string payload) => System.Text.Json.JsonSerializer.Deserialize<TValue>(payload);
    }
}
