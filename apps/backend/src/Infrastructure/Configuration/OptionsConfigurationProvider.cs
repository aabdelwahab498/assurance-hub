using Asap.Shared.Abstractions;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Configuration;

/// <summary>Adapts the options pattern to the layer-neutral configuration port.</summary>
internal sealed class OptionsConfigurationProvider<TOptions>(IOptions<TOptions> options)
    : IConfigurationProvider<TOptions>
    where TOptions : class
{
    public TOptions Value => options.Value;
}

/// <summary>Platform-wide, non-secret settings bound from the <c>Asap</c> configuration section.</summary>
public sealed class PlatformOptions
{
    public const string SectionName = "Asap";

    public string Environment { get; init; } = "local";

    public PlatformDescriptor Platform { get; init; } = new();
}

public sealed class PlatformDescriptor
{
    public string Name { get; init; } = "AI Software Assurance Platform";

    public string ApiVersion { get; init; } = "v1";
}
