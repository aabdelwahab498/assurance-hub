# 25 — Infrastructure Runtime Foundation v1.0 (Volume 2.2)

Status: complete. Scope: **runtime adapters only** — no entity, no repository, no controller, no
business feature. Frontend and `packages/contracts` are unmodified.

## 1. What this volume adds

| Capability | Contract (inner layer) | Adapter (Infrastructure) | Enabled by |
| --- | --- | --- | --- |
| Database | `IUnitOfWork`, `ITransaction` (`Asap.Application`) | `PlatformDbContext`, `EfUnitOfWork` (EF Core 9 + Npgsql) | `Asap:Database:Enabled` |
| Cache | `ICacheService` (`Asap.Shared`) | `MemoryCacheService`, `RedisCacheService` | `Asap:Cache:Provider` = `Memory` \| `Redis` |
| Messaging | `IMessageBus`, `MessageEnvelope`, `RetryPolicy` (`Asap.Shared`) | `InMemoryMessageBus`, `RabbitMqMessageBus` | `Asap:Messaging:Transport` = `InMemory` \| `RabbitMq` |
| Observability | — | `ObservabilitySetup` (OpenTelemetry traces, metrics, logs) | `Asap:Telemetry:*` |
| Health | — | `/health`, `/health/live`, `/health/ready` with tagged probes | always |

Every adapter is selected by configuration, so the host boots with zero external dependencies in
development and CI while the production profile enables PostgreSQL, Redis and RabbitMQ.

## 2. Persistence

`PlatformDbContext` is the single EF Core context for the modular monolith. It declares **no
`DbSet`** — entities arrive with their bounded context. It applies `IEntityTypeConfiguration`
discovery so a module contributes mapping without editing the context, and `EfUnitOfWork` wraps
`SaveChangesAsync` in an execution-strategy-aware transaction so Npgsql retries stay correct.
`DesignTimeDbContextFactory` enables `dotnet ef migrations` before any host configuration exists.

## 3. Cache and messaging

`ICacheService` is a strongly typed, prefix-namespaced port (`Get`, `Set`, `GetOrCreate`, `Remove`,
`Exists`) with a shared `JsonPayloadSerializer`, so switching Memory to Redis changes one setting.
`IMessageBus` publishes an immutable `MessageEnvelope` (message id, correlation id, tenant, type,
occurred-at). The RabbitMQ adapter uses the fully asynchronous 7.x client and declares the retry and
dead-letter topology up front; the in-memory transport keeps development and integration tests
dependency-free.

## 4. Observability

Traces, metrics and logs are emitted through OpenTelemetry with ASP.NET Core, HttpClient, EF Core
and runtime instrumentation, a configurable trace sampling ratio, and a console exporter in
development. `x-correlation-id` remains the join key across API, AI platform and workers.

**Known gap — OTLP export (deferred to Volume 2.3):** the `Asap:Telemetry:OtlpEndpoint` setting is
bound and carried through every deployment profile, but the exporter package itself is not
referenced. Every published version of `OpenTelemetry.Exporter.OpenTelemetryProtocol`, including
1.12.0, currently reports advisory GHSA-4625-4j76-fww9, and the solution builds with
`TreatWarningsAsErrors` plus NuGet audit enabled. Shipping a knowingly vulnerable dependency was
rejected over relaxing the security gate. Adding the package once the advisory clears is a
one-line change plus three `AddOtlpExporter` calls.

## 5. Health probes

| Probe | Tags | Behaviour |
| --- | --- | --- |
| `/health/live` | `live` | Host only; never touches an external dependency |
| `/health/ready` | `ready` | `application`, `database`, `cache`, `messaging` |
| `/health` | all | Full report |

A disabled dependency reports healthy with an explanatory description
(`"database disabled for this environment"`), so readiness is meaningful in every environment.

## 6. Docker and CI/CD

`infrastructure/compose/docker-compose.yml` now runs PostgreSQL 16, Redis 7 and RabbitMQ 4 with
persistent volumes, health-gated `depends_on`, and configuration injected through the
`ASAP__SECTION__KEY` convention. `docker-compose.prod.yml` describes the production structure:
pre-built images, replicas, resource limits, and secret-manager-injected endpoints — no credential is
committed. All three images run as a non-root user; the two HTTP images carry a `HEALTHCHECK`.

`.github/workflows/backend.yml` runs restore, `dotnet format --verify-no-changes`, a Release build
(warnings and vulnerable packages fail it), the full test suite with coverage, the architecture
verification script, and a Buildx image build. `.github/workflows/python.yml` lints and import-checks
both Python runtimes.

## 7. Verification

```text
dotnet build   0 warnings, 0 errors
dotnet test    48 passed  (11 architecture, 23 unit, 14 integration)
scripts/verify-architecture.sh   all PASS
GET /health/ready -> 200 {"status":"healthy", checks: application, database, cache, messaging}
```

Architecture guards were tightened rather than relaxed: exactly one `DbContext` may exist, it may
declare no `DbSet`, and no controller, business endpoint or repository may appear anywhere in
`apps/backend/src`.
