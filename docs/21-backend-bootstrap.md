# 21 — Backend Foundation & Platform Bootstrap v1.0

Status: complete. Scope: **architecture only**. No business logic, no endpoints, no persistence,
no external service connections. Frontend, `packages/contracts` and `docs/00`–`docs/20` are unmodified.

## 1. Repository architecture

```text
apps/
    frontend/        -> see "Assumption A1": the frozen frontend stays at the repo root
    backend/         ASP.NET Core 9 solution (modular monolith)
    ai-platform/     FastAPI 3.13 AI orchestration host
    workers/         Python worker host
packages/
    contracts/       existing, untouched (single source of truth)
    shared/          language-neutral build-time assets (empty by design)
    sdk/             generated API clients (produced in Volume 2)
infrastructure/
    docker/          one Dockerfile per runtime
    compose/         local topology (apps only)
    monitoring/      observability plan
    environments/    environment profiles (non-secret defaults)
docs/                existing + this volume's documents
scripts/             bootstrap.sh, verify-architecture.sh
```

## 2. ASP.NET Core foundation

One solution, `apps/backend/Asap.sln`, six source projects and one test project.

| Project | Purpose | May reference |
| --- | --- | --- |
| `Asap.Shared` | Result pattern, error model, exceptions, validation, domain/integration events, clock, logging, configuration, correlation, tenant and permission contexts | nothing |
| `Asap.Domain` | Entity / AggregateRoot / ValueObject primitives, tenancy and audit contracts | Shared |
| `Asap.Application` | CQRS abstractions (`ICommand`, `IQuery`, handlers), `IUnitOfWork`, composition root | Domain (+ Shared transitively) |
| `Asap.Modules` | 14 bounded contexts as **folders only**, each with `Application/`, `Domain/`, `Infrastructure/`, `Contracts/` | Application |
| `Asap.Infrastructure` | Adapter composition root, `SystemClock`, reserved Persistence/Messaging folders | Application |
| `Asap.Api` | Host, middleware pipeline, OpenAPI document, health probes | Infrastructure, Modules |
| `Asap.Architecture.Tests` | xUnit tests that fail the build on a dependency-rule violation | Api (whole graph) |

Modules: Identity, Organizations, Workspaces, Projects, Missions, Findings, Security, SEO,
Remediation, Release, Reports, Notifications, Team, Settings.

The only mapped routes are `/health/live`, `/health/ready` and `/openapi.json` — platform
infrastructure, not business endpoints.

## 3. Python AI foundation

`apps/ai-platform` is a single FastAPI app with an application factory (`create_app`) and packages for
`api`, `orchestrator`, `providers`, `prompt_engine`, `agents`, `knowledge`, `embeddings`, `rag`,
`tools`, `workflows`, `shared`. `shared/result.py` mirrors the .NET `Result`/`Error` shape verbatim so
the same failure taxonomy crosses runtimes; `shared/context.py` carries tenant, correlation and
permission scope forwarded by the API. No provider, model, prompt or vector store exists.

## 4. Worker foundation

`apps/workers` is one host process. `shared/base.py` defines `JobEnvelope`, `JobOutcome` and the
abstract `Worker`; `shared/registry.py` declares the seven capabilities (crawler, playwright,
lighthouse, seo, security, accessibility, scheduler) and the job types each will handle. `workers/host.py`
boots, logs the registry and exits — nothing is consumed and no browser is launched.

## 5. Shared engineering layer coverage

Result pattern, error model, exception base types, validation abstraction, domain events,
integration events, event bus interface, logging interface, configuration abstraction, time
provider, correlation context, multi-tenant context, permission context. All are interfaces or
immutable value types; the only concrete implementations are `SystemClock` and
`HttpCorrelationContext`, both required for the host to compile and run.

## 6. Environment and tooling

.NET 9 (`global.json`, `Directory.Build.props`: nullable enabled, latest C#, warnings as errors),
Python 3.13 with `uv`-compatible `pyproject.toml` files, Docker per runtime, Compose for apps only,
health checks on both HTTP runtimes, and structured console logging with `x-correlation-id`
propagation as the cross-runtime join key.
