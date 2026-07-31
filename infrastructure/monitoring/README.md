# Observability plan

| Signal | Standard | Source | Status |
| --- | --- | --- | --- |
| Logs | Structured JSON, correlation id on every entry | all three apps | implemented (OpenTelemetry logging + console exporter) |
| Traces | OpenTelemetry; ASP.NET Core, HttpClient and EF Core instrumentation | backend | implemented (console exporter; OTLP deferred) |
| Metrics | OpenTelemetry runtime + ASP.NET Core meters | backend | implemented (console exporter; OTLP deferred) |
| Health | `/health`, `/health/live`, `/health/ready` | backend, ai-platform | implemented |
| OTLP export | `Asap:Telemetry:OtlpEndpoint` -> collector | all | deferred to Volume 2.3, see below |

`x-correlation-id` is the single join key across the three runtimes.

## Configuration

```text
ASAP__TELEMETRY__SERVICENAME          logical service name on every signal
ASAP__TELEMETRY__CONSOLEEXPORTER      true in development, false in production
ASAP__TELEMETRY__TRACESAMPLINGRATIO   1.0 in development, 0.1 in production
ASAP__TELEMETRY__OTLPENDPOINT         collector endpoint (bound, not yet exported to)
```

## OTLP gap

The OTLP endpoint is bound and plumbed through every deployment profile, but
`OpenTelemetry.Exporter.OpenTelemetryProtocol` is not referenced: every published version, up to and
including 1.12.0, reports advisory GHSA-4625-4j76-fww9, and the backend solution fails the build on
any vulnerable package. The collector service and the exporter reference land together in Volume 2.3
once the advisory clears.
