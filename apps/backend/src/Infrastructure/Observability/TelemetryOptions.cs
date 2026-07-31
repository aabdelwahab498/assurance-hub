namespace Asap.Infrastructure.Observability;

/// <summary>Non-secret telemetry settings bound from <c>Asap:Telemetry</c>.</summary>
public sealed class TelemetryOptions
{
    public const string SectionName = "Asap:Telemetry";

    public bool Enabled { get; init; } = true;

    public string ServiceName { get; init; } = "asap-api";

    public string ServiceNamespace { get; init; } = "asap";

    public string ServiceVersion { get; init; } = "2.2.0";

    /// <summary>Console exporter is the development default; no collector is required.</summary>
    public bool ConsoleExporter { get; init; } = true;

    /// <summary>
    /// OTLP collector endpoint, e.g. <c>http://otel-collector:4317</c>. Bound and carried through the
    /// deployment profiles, but the OTLP exporter package itself is deferred to Volume 2.3: every
    /// published version of <c>OpenTelemetry.Exporter.OpenTelemetryProtocol</c> currently trips the
    /// solution's zero-vulnerability build gate (GHSA-4625-4j76-fww9).
    /// </summary>
    public string OtlpEndpoint { get; init; } = string.Empty;

    /// <summary>Head-based sampling ratio between 0 and 1.</summary>
    public double TraceSamplingRatio { get; init; } = 1.0;
}

/// <summary>The single ActivitySource name every runtime uses when starting a platform span.</summary>
public static class PlatformTelemetry
{
    public const string ActivitySourceName = "Asap.Platform";

    public const string MeterName = "Asap.Platform";
}
