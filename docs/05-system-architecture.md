# 05 — System Architecture

This document describes the layered architecture of the frontend as it exists
today, the dependency-injection seam that lets an ASP.NET Core backend replace
the in-memory adapters without touching UI code, and the documentation-only
target backend topology that `packages/contracts` is designed to serve.

## 1. Layered architecture

```text
routes/            src/routes/**              TanStack Router file-based routes.
                    |                          Own layout shells (route.tsx) and loaders.
                    v
features/           src/features/<module>/     pages/, components/, queries.ts.
                    |                          UI composition + TanStack Query hooks.
                    v
queries             src/features/<module>/queries.ts
                    |                          useQuery/useMutation wired to a typed service.
                    v
typed service       src/services/<module>/types.ts   (interfaces)
contracts           src/shared/services/contracts.ts (cross-cutting interfaces)
                    |
                    v
adapters            src/services/<module>/dataset.ts + index.ts   (in-memory today)
                    src/services/http.ts                          (transport seam)
```

Each layer only depends on the layer directly beneath it:

- `src/routes/**` imports from `src/features/<module>` (pages/components) and
  never imports a service or dataset directly.
- `src/features/<module>` imports its own `queries.ts`, which is the only
  place in a feature package allowed to call `getService(...)` or import a
  `src/services/<module>` module.
- `src/services/<module>/types.ts` declares interfaces only — no runtime
  logic — so it can be satisfied by either the current in-memory adapter or a
  future `fetch`-based HTTP adapter.
- `src/services/<module>/dataset.ts` is the concrete, deterministic in-memory
  implementation. `src/services/http.ts` is the shared transport primitive
  every module's dataset/service layer funnels through.

## 2. Request / data-flow diagram

```mermaid
sequenceDiagram
    participant Route as src/routes/security/dashboard.tsx
    participant Feature as src/features/security/pages
    participant Query as src/features/security/queries.ts
    participant Registry as src/shared/services/registry.ts
    participant Service as src/services/security/index.ts
    participant Dataset as src/services/security/dataset.ts
    participant HTTP as src/services/http.ts

    Route->>Feature: render page component
    Feature->>Query: useQuery(["security","scans"], ...)
    Query->>Service: securityScanService.list(params)
    Service->>Dataset: read in-memory records
    Dataset->>HTTP: request(path, resolver)
    HTTP-->>Dataset: resolved data (simulated latency)
    Dataset-->>Service: Paginated<SecurityScan>
    Service-->>Query: Paginated<SecurityScan>
    Query-->>Feature: data, isLoading, error
    Feature-->>Route: rendered UI
```

For cross-cutting concerns (notifications, search, audit, uploads, comments,
tags, integrations) the same shape applies, but the service is resolved
through the DI registry instead of a direct module import:

```mermaid
sequenceDiagram
    participant Feature as any src/features/<module>
    participant Registry as getService() (src/shared/services/registry.ts)
    participant Contract as SharedServiceMap (src/shared/services/contracts.ts)
    participant Adapter as bootstrap-registered adapter

    Feature->>Registry: getService("notificationService")
    Registry->>Registry: lookup registry[key]
    alt not registered
        Registry-->>Feature: throw Error("... is not registered")
    else registered
        Registry-->>Feature: NotificationService implementation
    end
    Feature->>Adapter: list(params) / markRead(ids) / subscribe(handler)
```

## 3. The DI service registry

`src/shared/services/registry.ts` is the single seam between UI code and any
backend. It exposes:

- `registerService(key, implementation)` and `registerServices(services)` —
  called once at application bootstrap to populate the registry with concrete
  adapters.
- `getService(key)` — the only way feature code obtains a service instance;
  throws `Error('[services] "<key>" is not registered. Register an adapter
  during bootstrap.')` if nothing has been registered, which fails fast
  instead of silently returning `undefined`.
- `isServiceRegistered(key)` — used for optional/guarded integrations.

The registry is typed against `SharedServiceMap`
(`src/shared/services/contracts.ts`), which enumerates every cross-cutting
service the platform exposes: `activityService`, `notificationService`,
`searchService`, `auditService`, `filterService`, `sortingService`,
`paginationService`, `exportService`, `uploadService`, `downloadService`,
`attachmentService`, `artifactService`, `tagService`, `labelService`,
`historyService`, `commentService`, `integrationService`. Each entry is an
interface (`NotificationService`, `SearchService`, `AuditService`, ...)
composed from the shared primitives in `src/shared/types/core.ts`
(`Paginated<T>`, `QueryParams`, `ID`) and `src/shared/enums`
(`ExportFormat`, `NotificationType`). Module-specific services (Automation,
Security, Remediation, Release, Reports, AI Security, Quality, SEO, Team,
Platform Settings) follow the identical interface-first pattern but are
resolved through their own `src/services/<module>/index.ts` barrel rather
than through the shared registry, since they are consumed by exactly one
feature package rather than shared across modules.

Because every consumer depends on the `*Service` interface and never on a
concrete class, swapping the in-memory adapters for an HTTP client is a
bootstrap-time change only: replace whatever populates the registry today
with a set of adapters that implement the same interfaces by calling
`fetch()` against the ASP.NET Core API, and register them with the same
keys. No route, feature component, or `queries.ts` file changes.

## 4. The HTTP swap point

`src/services/http.ts` is the literal seam referenced throughout the
documentation set:

```ts
export const API_BASE = "/api";
export class ServiceError extends Error { code, details }
export async function request<T>(path, resolver, options?) { ... }
export function paginate<T>(items, page, pageSize) { ... }
```

Today, `request()` ignores `path` and `API_BASE`, waits a simulated
`LATENCY_MS` (420ms default, overridable per call), and resolves whatever
in-memory `resolver()` a dataset module passes in. `paginate()` slices an
in-memory array into a `Paginated<T>` shape. The documented cutover (see
`docs/00-overview.md`'s reading order for backend engineers, and the reserved
migration/cutover plan at `docs/1x`) is: keep the exact same `request<T>`
signature, but replace its body with `fetch(`${API_BASE}${path}`, options)`
against the ASP.NET Core API, and delete `paginate()` in favor of
server-computed pagination. Every `src/services/<module>/dataset.ts` module
already calls through `request()`, so this is a one-file change plus adapter
registration.

## 5. Deterministic in-memory adapters

Every module folder under `src/services/` (`automation`, `security`,
`remediation`, `release`, `reports`, `ai-security`, `quality`, `seo`, `team`,
`platform-settings`) follows the same three-file shape:

- `types.ts` — interfaces and enums only, the wire contract.
- `dataset.ts` — a deterministic, seeded in-memory array plus functions that
  implement the module's service interface by filtering/sorting/paginating
  that array and calling `request()`/`paginate()` from `src/services/http.ts`.
- `index.ts` — barrel export wiring the dataset's implementation to the
  module's service interface (and, for shared services, registering it with
  `registerService`).

Home, Dashboard, Projects and Auth use a flatter shape
(`src/services/home/*`, `src/services/dashboardService.ts`,
`src/services/projectService.ts`, `src/services/authService.ts`, plus the
root `src/services/dataset.ts` and `src/services/types.ts`), predating the
per-module split but following the same "interface + deterministic dataset"
discipline. Determinism matters for two reasons documented in the codebase:
it lets Cypress/manual QA rely on stable fixture data, and it lets the
Mermaid flows in `docs/02-business-flows.md` describe exact request/response
shapes without a live backend.

## 6. SSR / edge runtime constraints

The application is a TanStack Start app (`@tanstack/react-start`) built with
Vite via `@lovable.dev/vite-tanstack-config` (`vite.config.ts`), which wires
TanStack devtools, `tanstackStart`, `viteReact`, Tailwind, `tsConfigPaths`,
and **Nitro targeting Cloudflare as the default build target** — meaning the
production SSR entry is expected to run as a Cloudflare Worker-style
`fetch(request, env, ctx)` handler, not a long-lived Node process.
`vite.config.ts` redirects the bundled server entry to `src/server.ts`:

```ts
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const handler = await getServerEntry(); // @tanstack/react-start/server-entry
    return await normalizeCatastrophicSsrResponse(await handler.fetch(request, env, ctx));
  },
};
```

`src/server.ts` exists purely to harden that edge entry point: it lazily
imports the TanStack Start server entry (avoiding eager module evaluation
cost on cold start, which matters on Workers-style runtimes), and wraps every
response to catch the case where h3 (TanStack Start's internal HTTP layer)
swallows an in-handler throw into an opaque `{"unhandled":true,"message":
"HTTPError"}` 500 JSON body — `normalizeCatastrophicSsrResponse` detects that
shape and re-renders a proper error page (`src/lib/error-page.ts`) instead.
This has direct architectural consequences that later docs (accessibility,
NFRs, migration) should assume as constraints:

- No Node-only APIs (`fs`, native modules, long-lived in-memory caches across
  requests) may be introduced into anything reachable from `src/server.ts` or
  `src/router.tsx`, since the runtime target is edge/Workers-compatible.
- `src/router.tsx`'s `getRouter()` creates a fresh `QueryClient` per router
  instance — correct for a stateless, per-request edge worker model where
  no server-side query cache can be safely shared across requests/tenants.
- The in-memory datasets under `src/services/*/dataset.ts` are module-level
  singletons within one worker isolate; they are explicitly a development/demo
  convenience and are not a substitute for a real multi-tenant datastore —
  they must be fully replaced (not merely proxied) when the HTTP adapters land,
  since a Cloudflare Worker gives no durable, cross-request memory guarantee.

## 7. Module boundary rules

- A route file (`src/routes/**`) may only import from its own module's
  `src/features/<module>` package and shared chrome (`src/components`,
  `src/shared`). It must never import another module's `queries.ts` or
  `src/services/<module>` directly.
- A feature package's `queries.ts` is the only file permitted to call
  `getService()` or import from `src/services/<module>` /
  `src/services/http.ts`. Presentational components inside
  `src/features/<module>/components` receive data as props from
  `queries.ts`-backed hooks, never fetch it themselves.
- `src/shared/**` may be imported by any layer above it, but never imports
  from `src/features/**` or `src/routes/**` (one-directional dependency).
- `src/services/<module>/types.ts` may only import from `@/shared/enums` and
  `@/shared/types` (or, in the newer contracts-aligned modules, from sibling
  files in the same module folder) — never from `src/features` or
  `src/routes`, preserving its role as a pure wire contract.
- `packages/contracts/**` has zero dependency on `src/**`; it is a standalone
  workspace package (`packages/contracts/package.json`, name
  `@asap/contracts`) intended to be published/consumed independently by both
  the frontend and the future backend, per its own `tsconfig.json`.

## 8. `packages/contracts` as the shared kernel

`packages/contracts` is structured as one folder per bounded context —
`common`, `auth`, `workspace`, `project`, `mission`, `quality`, `security`,
`ai` are fully populated today; `scan` and `seo` contain only `enums.ts`;
`finding`, `remediation`, `automation`, `release`, `reports`, `notifications`,
`search`, `team`, `settings` are reserved directories awaiting population.
Every populated context follows the same file split:

```text
<context>/
  enums.ts     domain-specific enums not already in common/enums.ts
  models.ts    aggregate/entity/value-object interfaces (AuditableEntity-based)
  dtos.ts      wire-shaped request/response payloads (distinct from models.ts
               where the API surface differs from the domain shape)
  commands.ts  write-intent payload shapes, paired with common/messaging.ts's
               Command<TName, TPayload> envelope
  queries.ts   read-intent payload shapes, paired with Query<TName, TPayload>
  events.ts    DomainEvent<TName, TPayload> shapes emitted by the aggregate
  services.ts  the service interface(s) a backend implementation must satisfy
  index.ts     barrel re-exporting all of the above
```

`packages/contracts/common/` holds the primitives every context depends on:
`primitives.ts` (`ID`, `ISODateString`, `Paginated<T>`, `QueryParams`,
`AuditableEntity`, ...; deliberately mirrors `src/shared/types/core.ts`),
`enums.ts` (mirrors `src/shared/enums/index.ts` verbatim in value, per its
own header comment), `errors.ts` (`ErrorCode`, `ApiError`, RFC 7807
`ProblemDetails`, and a discriminated `Result<T>`), and `messaging.ts`
(`DomainEvent`, `Command`, `Query`, `EventHandler` envelopes, each carrying
`tenantId`/`workspaceId`/`actorId`/`correlationId`/`causationId` for
multi-tenant, traceable messaging).

The intended role of this package (per its own doc comments, e.g.
`packages/contracts/mission/models.ts`: "Derived from
src/services/home/{types,actions}.ts") is to be the **shared kernel** in the
domain-driven-design sense: a small, stable, dependency-free contract layer
that both the frontend (today, by hand-alignment with `src/services/*/types.ts`)
and the future ASP.NET Core backend compile against, so that neither side can
silently drift from the agreed wire shape. It is not yet wired into the
frontend build (no `src/**` file imports from `@asap/contracts` today); the
present state is "contract-first backend design," with the frontend's
existing `src/shared/types` and `src/services/*/types.ts` serving as the
interim source of truth until the HTTP cutover.

## 9. Target backend topology (documentation only)

No backend exists in this repository. The following topology is a
documentation-only projection of what `packages/contracts` is designed to
sit between, derived from the comments in `src/services/http.ts`
("`fetch()` against the real API"), `src/services/*/types.ts`
("An ASP.NET Core API will fulfil them ... without any UI refactor"), and
the AI-specific contracts in `packages/contracts/ai/`.

```mermaid
graph TB
    subgraph "Edge"
        CDN[Cloudflare CDN / Assets]
        Worker[Cloudflare Worker\nsrc/server.ts SSR entry]
    end

    subgraph "Frontend runtime"
        SPA[TanStack Start app\nsrc/routes, src/features]
    end

    subgraph "ASP.NET Core API (target, not implemented)"
        API[ASP.NET Core Web API\nimplements packages/contracts *services.ts]
        Auth[Identity / AuthN-AuthZ]
    end

    subgraph "Background processing (target)"
        Queue[Message / Event Bus]
        Workers[Background Workers\nscan runners, patch generators,\nreport renderers, retention purge]
    end

    subgraph "AI Gateway (target)"
        AIGW[AI Gateway\nmodel routing, prompt policy]
        LLM[LLM providers]
    end

    subgraph "Data (target)"
        DB[(Relational Database\nmulti-tenant, tenantId-scoped)]
        Blob[(Object Storage\nartifacts, patches, reports)]
    end

    CDN --> Worker --> SPA
    SPA -->|fetch via src/services/http.ts| API
    API --> Auth
    API --> DB
    API --> Blob
    API -->|publish DomainEvent| Queue
    Queue --> Workers
    Workers --> DB
    Workers --> Blob
    Workers -->|publish completion events| Queue
    API --> AIGW
    AIGW --> LLM
    Queue -.->|mission/scan/finding progress| API
```

### Component responsibility table

| Component | Responsibility | Contract module it satisfies |
|---|---|---|
| TanStack Start app (`src/routes`, `src/features`) | Rendering, routing, client-side caching (TanStack Query), calling services through `getService`/module barrels. | Consumer of every `*Service` in `src/shared/services/contracts.ts` and, eventually, `packages/contracts/*/services.ts`. |
| Cloudflare Worker SSR entry (`src/server.ts`) | Edge-hosted SSR, error normalization, no durable state. | N/A (transport/runtime only). |
| ASP.NET Core Web API | Implements every `*Service` interface currently mocked in `src/services/*/dataset.ts`; owns request validation, authorization, multi-tenant scoping. | `packages/contracts/{auth,workspace,project,mission,security,quality,ai}/services.ts` and the reserved `{scan,finding,remediation,automation,release,reports,notifications,search,team,settings}` modules once populated. |
| Identity / AuthN-AuthZ | Issues sessions/tokens, enforces `UserRole`/`Permission` (`src/shared/enums`), backs `authService` (`src/services/authService.ts`). | `packages/contracts/auth/*`. |
| Message / Event Bus | Delivers `DomainEvent<TName, TPayload>` (`packages/contracts/common/messaging.ts`) between the API and background workers; backs `mission.*`, `security.*` events today defined in the contracts package. | `packages/contracts/{mission,security}/events.ts` and reserved `*/events.ts`. |
| Background workers | Long-running scan execution, AI patch generation, report rendering, scheduled report dispatch (`ScheduledReport`), retention/purge sweeps. | `packages/contracts/{quality,security}/services.ts`, reserved `remediation`/`reports`/`automation` services. |
| AI Gateway | Centralizes LLM calls behind a policy/routing layer for root-cause analysis, fix generation, explanations (`ExplanationAudience` in `src/services/remediation/types.ts`), and Copilot suggestions (`SuggestedAction` in `packages/contracts/mission/models.ts`). | `packages/contracts/ai/*`. |
| Relational database | System of record for every aggregate in `docs/04-domain-model.md`, partitioned/scoped by `tenantId`/`workspaceId`. | All `*/models.ts` files across `packages/contracts`. |
| Object storage | Stores `Artifact`, `ScanArtifact`, `ReleaseEvidence`, generated `Report` files, and `Patch`/`FixDiff` payloads referenced by ID from the database. | `Artifact` (`src/shared/types/domain.ts`), `ScanArtifact`/`ReleaseEvidence`/`ReportDefinition` (module `types.ts` files). |

## 10. Summary of the swap path

1. Implement the ASP.NET Core API against `packages/contracts/*/services.ts`
   (populating the reserved modules first) and/or the interfaces already
   present in `src/services/*/types.ts`.
2. Write HTTP adapters that satisfy the exact same TypeScript interfaces the
   in-memory `dataset.ts` modules satisfy today.
3. Change the body of `request()` in `src/services/http.ts` from the
   simulated resolver to a real `fetch(`${API_BASE}${path}`)` call.
4. Register the HTTP adapters at bootstrap through
   `registerService`/`registerServices` (`src/shared/services/registry.ts`)
   in place of the in-memory ones, and swap each module's `index.ts` barrel
   to export the HTTP-backed implementation.
5. No change is required in `src/routes/**`, `src/features/**/pages`,
   `src/features/**/components`, or any `queries.ts` call site, because every
   one of them depends only on the `*Service` interfaces described in this
   document.
