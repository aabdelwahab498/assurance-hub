# Observability plan

Signals, owners and endpoints agreed in Volume 1 (no collector is deployed yet).

| Signal | Standard | Source | Volume |
| --- | --- | --- | --- |
| Logs | Structured JSON, correlation id on every entry | all three apps | 1 (abstractions) |
| Traces | OpenTelemetry, `x-correlation-id` propagated API -> AI -> workers | all | 2 |
| Metrics | OpenTelemetry / Prometheus scrape | backend, workers | 2 |
| Health | `/health/live`, `/health/ready` | backend, ai-platform | 1 (implemented) |

`x-correlation-id` is the single join key across the three runtimes.
