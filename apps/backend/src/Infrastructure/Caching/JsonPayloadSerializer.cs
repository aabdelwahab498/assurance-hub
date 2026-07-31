using System.Text.Json;
using System.Text.Json.Serialization;
using Asap.Shared.Abstractions;

namespace Asap.Infrastructure.Caching;

/// <summary>Default serializer for cache and message payloads. The only place JSON settings are defined.</summary>
internal sealed class JsonPayloadSerializer : IPayloadSerializer
{
    internal static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public string Serialize<TValue>(TValue value) => JsonSerializer.Serialize(value, Options);

    public TValue? Deserialize<TValue>(string payload) => JsonSerializer.Deserialize<TValue>(payload, Options);
}
