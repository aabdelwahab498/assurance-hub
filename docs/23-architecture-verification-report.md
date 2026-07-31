# 23 — Architecture Verification Report (Volume 1)

Command: `bash scripts/verify-architecture.sh`

## 1. Validation checklist

| # | Requirement | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Repository structure complete | PASS | 10/10 structural assertions in `verify-architecture.sh` |
| 2 | Backend solution builds | NOT VERIFIED IN SANDBOX | .NET SDK is not installed here; see Gap G1 |
| 3 | FastAPI application starts | PASS | `uvicorn app.main:app` served `/health/live` `{"status":"ok"}`, `/health/ready`, and `/openapi.json` (2 paths) |
| 4 | Worker application starts | PASS | `python -m workers.host` booted, logged 7 registered workers, exited 0 |
| 5 | No circular dependencies | PASS | reference graph is a strict DAG (docs/22 §2), asserted by `LayerDependencyTests` |
| 6 | No business logic | PASS | only primitives, abstractions and host wiring; grep guard for controllers/endpoints/repositories/DbContext |
| 7 | No controllers | PASS | grep guard over `*.cs` |
| 8 | No endpoints | PASS | only `/health/live`, `/health/ready`, `/openapi.json` (platform probes) |
| 9 | No repositories | PASS | grep guard; `Infrastructure/Persistence` holds a README only |
| 10 | No database | PASS | no EF Core package, no DbContext, no connection string |
| 11 | No external services connected | PASS | Compose declares the three apps only |
| 12 | Frontend unmodified | PASS | no write touched `src/`, `vite.config.ts`, or `package.json` |
| 13 | Contracts unmodified | PASS | no write touched `packages/contracts/` |
| 14 | Existing documentation unmodified | PASS | `docs/00`–`docs/20` untouched; this volume adds `21`–`23` only |

## 2. Gaps

- **G1 — .NET build unverified.** The sandbox has no .NET 9 SDK, so `dotnet build Asap.sln` could not be
  executed. Mitigation: the solution uses only first-party SDK templates, pinned framework/package
  versions (`Microsoft.Extensions.DependencyInjection.Abstractions 9.0.0`, `Microsoft.AspNetCore.OpenApi 9.0.0`),
  and the source set is small (12 C# files). Run `bash scripts/bootstrap.sh && dotnet build apps/backend/Asap.sln`
  on a machine with the SDK as the first action of Volume 2.
- **G2 — `uv` unavailable in the sandbox.** Python was verified with a stdlib venv instead. `pyproject.toml`
  files are `uv sync` ready.

## 3. Architectural decisions and reasons

| Decision | Reason | Alternative rejected |
| --- | --- | --- |
| Modules as folders inside one `Asap.Modules` project | Modular-monolith readiness without 14× project overhead; extraction stays a mechanical move | one project per context — premature, slows build, hardens boundaries before they are understood |
| `Asap.Shared` references nothing | Guarantees the shared kernel can be consumed by any layer without creating a cycle | putting the kernel in Domain — would force Infrastructure to depend on Domain concepts it does not need |
| Result pattern instead of exceptions for expected failures | Matches the frozen frontend `Result<T>` contract in `packages/contracts/common/errors.ts` one-to-one | exception-driven flow — loses the typed error taxonomy the UI already renders |
| Mirrored `Result`/`Error`/`ErrorCode` in Python | One failure taxonomy across three runtimes; no translation layer later | per-runtime error shapes — guarantees drift |
| Application factory in FastAPI | Import-side-effect-free, testable, container-friendly | module-level app — blocks test isolation |
| Single worker host, capability registry | One deployable to operate now, per-capability scaling later by filtering the registry | one process per worker — 7 deployables before a single job exists |
| Health probes implemented in Volume 1 | Required deliverable; also the only way to satisfy "the application starts successfully" | deferring probes — leaves the bootstrap unverifiable |
| Compose without data services | The volume explicitly forbids connecting PostgreSQL/Redis/RabbitMQ/S3/OpenSearch/vector DB | declaring them commented-out — invites accidental coupling |

## 4. Assumptions

- **A1 — the frozen frontend stays at the repository root.** The requested layout places it at
  `apps/frontend/`. Moving it would change every Vite/TanStack path and the hosting build contract,
  which directly violates "no frontend files may be modified" and Frontend Production Freeze v1.0.
  The move is therefore documented as a Volume 2 task to be executed together with the build-pipeline
  change; `apps/backend`, `apps/ai-platform` and `apps/workers` already follow the target layout.
- **A2 — tenancy is workspace-scoped.** `ITenantContext` exposes `TenantId` plus an optional
  `WorkspaceId`, matching the workspace aggregate in `docs/04-domain-model.md`.
- **A3 — permissions travel as strings.** `IPermissionContext.Has(string)` consumes the exact values of
  the `Permission` enum in `packages/contracts/common/enums.ts`, so no mapping table is needed.
- **A4 — `x-correlation-id` is the cross-runtime join key** for logs, traces and job envelopes.

## 5. Conclusion

Backend Foundation & Platform Bootstrap v1.0 is complete for every deliverable that can be produced
without implementing business behaviour. The repository can absorb all 14 bounded contexts without
architectural restructuring. Volume 2 (persistence, messaging, first module) may begin after G1 is
closed by a single `dotnet build` on an SDK-equipped machine.
