# 19. Architecture Decision Log

ADR-style record of the real architectural decisions already embedded in
this codebase. Status `Accepted` means the decision is live in `src/` today.

---

### ADR-0001: Adopt TanStack Start with file-based routing
- **Date**: Project inception
- **Status**: Accepted
- **Context**: The platform needs SSR-capable routing with type-safe params,
  deployable to an edge runtime, without a heavier meta-framework's
  server-component model.
- **Decision**: Use TanStack Start on top of TanStack Router with strict
  file-based routing under `src/routes/` (bare `$param`, `{-$optional}`,
  `$.` splat conventions; single `__root.tsx` shell), generating
  `routeTree.gen.ts` at build time.
- **Consequences**: Routing is declarative and type-safe; contributors must
  follow the documented file-naming table exactly (`src/routes/README.md`)
  rather than Next.js/Remix conventions. No `src/pages/` or `app/` directory
  is permitted.
- **Alternatives considered**: Next.js App Router (rejected: React Server
  Component model doesn't fit the edge-Worker deployment target as cleanly);
  Remix (rejected: TanStack's ecosystem alignment with TanStack Query/Router
  already used here).

---

### ADR-0002: Typed service contracts resolved through a DI registry
- **Date**: Project inception
- **Status**: Accepted
- **Context**: The frontend must be built and demoed before the ASP.NET Core
  backend exists, but must not require a rewrite when the backend ships.
- **Decision**: Every backend capability is expressed as a TypeScript
  interface (`packages/contracts/*`, `src/services/*/types.ts`,
  `src/shared/services/contracts.ts`). UI code resolves implementations only
  via `getService(key)` from `src/shared/services/registry.ts`; it never
  imports a concrete adapter directly.
- **Consequences**: Swapping an in-memory adapter for an HTTP adapter is a
  one-line registration change with zero UI diff (`docs/14-backend-roadmap.md`
  §14.9). Enforces a hard boundary that also prevents feature-to-feature
  coupling.
- **Alternatives considered**: Direct imports of service singletons
  (rejected: couples every consumer to the concrete implementation, blocking
  incremental backend cutover); React Context per service (rejected: more
  boilerplate for no additional benefit over a simple registry).

---

### ADR-0003: In-memory adapters with deterministic datasets first
- **Date**: Project inception
- **Status**: Accepted
- **Context**: A production-quality UI must be demonstrable, testable, and
  visually complete before backend investment begins.
- **Decision**: Every service module ships a full in-memory implementation
  backed by a deterministic dataset generator (`src/services/*/dataset.ts`),
  simulating latency and pagination through `src/services/http.ts`.
- **Consequences**: The entire platform is usable and testable with zero
  backend dependency; test data and demo data are identical by construction;
  a clear, single seam (`request()` in `http.ts`) is where real network calls
  get introduced later.
- **Alternatives considered**: Mocking at the network layer (e.g. MSW)
  (rejected for the primary path: adds indirection without benefit when the
  registry seam already isolates the UI; may still be used inside tests).

---

### ADR-0004: oklch semantic design tokens, dark-first
- **Date**: Project inception
- **Status**: Accepted
- **Context**: An enterprise security/quality console is primarily used in
  low-light, long-session, data-dense contexts, and needs perceptually
  uniform color for severity/status semantics.
- **Decision**: Define the palette in oklch color space as semantic CSS
  variables in `src/styles.css`, mirrored in typed form in
  `src/shared/tokens/index.ts`; design and default theme for dark mode first.
- **Consequences**: Consistent contrast and perceptual lightness across
  severity tones (critical/high/medium/low) regardless of hue; components
  never hardcode hex; light mode is a derived theme, not the primary design
  target.
- **Alternatives considered**: HSL/RGB tokens (rejected: uneven perceptual
  lightness across hues, harder to keep accessible contrast consistent);
  light-first design (rejected: mismatched with target usage pattern).

---

### ADR-0005: Shared foundation layer (`src/shared`)
- **Date**: Project inception (documented as "Volume 2.5" in
  `src/shared/README.md`)
- **Status**: Accepted
- **Context**: A platform with a dozen-plus feature modules risks massive
  duplication of types, enums, form validation, and UI primitives.
- **Decision**: Centralize types, enums, validators, constants, tokens,
  icons, utils, service contracts + registry, hooks, components, layouts,
  contexts, and providers under `src/shared`, with an explicit "never
  redeclare" rule enforced at review.
- **Consequences**: Consistent UX and type shapes platform-wide; a single
  place to evolve cross-cutting concerns (e.g. permission model, tone
  mapping); requires review discipline to prevent feature code from
  reintroducing local copies.
- **Alternatives considered**: Per-feature local primitives (rejected: what
  the shared layer was explicitly introduced to eliminate).

---

### ADR-0006: Deterministic PRNG-seeded datasets, not `Math.random()`
- **Date**: Project inception
- **Status**: Accepted
- **Context**: Demos, tests, and visual regression snapshots need stable,
  reproducible data.
- **Decision**: All dataset generators use seeded, formula-based generation
  (e.g. `seededSeries` sine-wave-based series in `src/services/dataset.ts`)
  anchored to a fixed reference date (`Date.UTC(2026, 6, 30)`), never
  `Math.random()` or `Date.now()`.
- **Consequences**: Identical output on every run, enabling visual regression
  testing (`docs/16-testing-strategy.md` §16.5) and reliable E2E assertions
  without data-dependent flakiness.
- **Alternatives considered**: `Math.random()` with a fixed seed library
  (rejected: adds a dependency for no benefit over simple deterministic
  formulas); static fixture JSON (rejected: harder to parametrize
  time-series length/shape per view).

---

### ADR-0007: Module-by-module volume delivery
- **Date**: Ongoing through project build-out
- **Status**: Accepted
- **Context**: A platform of this scope (12+ modules, 100+ routes) cannot be
  built or reviewed as one monolithic change.
- **Decision**: Deliver the platform in discrete "volumes," each scoped to
  one or a few bounded contexts (e.g. shared foundation as "Volume 2.5"),
  each independently reviewable and shippable.
- **Consequences**: Consistent incremental progress with reviewable diffs;
  the same volume-based sequencing pattern is reused for the backend
  migration phases (`docs/14-backend-roadmap.md` §14.8).
- **Alternatives considered**: Big-bang delivery (rejected: unreviewable,
  high risk of inconsistency across modules).

---

### ADR-0008: Copilot Home at `/`, metrics dashboard at `/dashboard`
- **Date**: Project inception
- **Status**: Accepted
- **Context**: Different users land on the platform wanting either an
  AI-assisted action surface or a traditional metrics overview.
- **Decision**: Root route `/` is the Copilot Home (`homeService`-driven,
  action/assistant oriented); the classic metrics dashboard is a distinct
  route `/dashboard` (`dashboardService`-driven).
- **Consequences**: Two distinct information architectures live side by
  side without one being shoehorned into the other; navigation and
  onboarding must clearly differentiate the two entry points.
- **Alternatives considered**: Single unified home combining both (rejected:
  conflated two different mental models — "what should I do" vs. "what is
  the current state" — into one crowded page).

---

### ADR-0009: RBAC via `ROLE_PERMISSIONS` map and `ActionButton`
- **Date**: Project inception
- **Status**: Accepted
- **Context**: Every mutating action across a dozen modules needs consistent
  permission gating without per-feature reimplementation.
- **Decision**: Centralize the role-to-permission map (`ROLE_PERMISSIONS` in
  `src/shared/constants/index.ts`) consumed by `src/shared/contexts/platform-context.tsx`,
  and require all mutating UI actions to render through the shared
  `ActionButton` component (`src/shared/components/action-button.tsx`) which
  checks permission before rendering as enabled/visible.
- **Consequences**: Single source of truth for who can do what; when the
  backend ships, the same permission strings become JWT claims issued by
  `Asap.Identity` (`docs/14-backend-roadmap.md` §14.7) with no UI redesign.
- **Alternatives considered**: Per-page ad hoc `if (role === ...)` checks
  (rejected: inconsistent, unauditable, and impossible to keep in sync
  across 100+ routes).

---

### ADR-0010: TanStack Query for server state
- **Date**: Project inception
- **Status**: Accepted
- **Context**: Service calls (even against in-memory adapters) need caching,
  request deduplication, and background refetch semantics consistent with
  how they will behave against a real API.
- **Decision**: Use `@tanstack/react-query` for all data fetched via
  `getService(...)`, with the `QueryClient` constructed once in
  `src/router.tsx` and provided through router context.
- **Consequences**: Loading/error/stale states behave identically today
  (in-memory) and after cutover (HTTP), since TanStack Query does not care
  whether `request()` resolves from a `setTimeout` or a real `fetch`.
- **Alternatives considered**: Bespoke hooks with manual `useState`/`useEffect`
  fetching (rejected: no caching/dedup, and a rewrite would be needed at
  backend cutover); Redux + thunks (rejected: unnecessary global state
  machinery for what is fundamentally server-state caching).

---

### ADR-0011: URL as state
- **Date**: Project inception
- **Status**: Accepted
- **Context**: Filters, pagination, sort, and selection need to be
  shareable, bookmarkable, and survive refresh across a dense, table-heavy
  platform.
- **Decision**: Encode list/table/filter state in the URL search params via
  TanStack Router's typed search param APIs and the `use-query-state.ts`
  hook (`src/shared/hooks/use-query-state.ts`), rather than component-local
  state.
- **Consequences**: Deep-linkable views (e.g. a filtered finding list) work
  by default; state persistence logic is centralized in one hook rather than
  reimplemented per table.
- **Alternatives considered**: Component-local `useState` for filters
  (rejected: not shareable/bookmarkable, lost on refresh); global client
  state store for UI filters (rejected: URL already is the natural
  persistence layer for this kind of state).

---

### ADR-0012: Jobs engine models all long-running work uniformly
- **Date**: Project inception
- **Status**: Accepted
- **Context**: Scans, test executions, AI analysis, and report generation
  are all long-running, asynchronous, and need consistent progress UX.
- **Decision**: Model every long-running action as a `Job` with a shared
  `JobPhase` lifecycle (`src/services/core/jobs.ts`:
  queued → initializing → running → processing → ai-analysis → completed →
  report-ready, or failed/cancelled), exposed via `JobService`
  subscribe/subscribeToJob and the `use-jobs.ts` hook.
- **Consequences**: One progress UI pattern platform-wide; the contract is
  explicitly documented as mirroring "the server-sent-events surface the
  ASP.NET Core API will expose," so backend workers
  (`docs/14-backend-roadmap.md` §14.5) implement the same phase model rather
  than inventing a new one.
- **Alternatives considered**: Per-module bespoke progress/polling logic
  (rejected: inconsistent UX and duplicated plumbing across scan,
  automation, AI, and report flows).

---

### ADR-0013: Event-driven backend target
- **Date**: Backend roadmap definition
- **Status**: Accepted (target architecture; not yet implemented)
- **Context**: Scan, AI, automation, and report generation are naturally
  asynchronous, cross module boundaries, and must not block API request
  threads.
- **Decision**: Target an event-driven backend: modules publish integration
  events through a durable transactional outbox onto a message bus; workers
  consume events to perform long-running work and publish completion events
  back, which the API/Gateway surfaces to the frontend as job/notification
  updates (`docs/14-backend-roadmap.md` §14.5–14.6).
- **Consequences**: Modules stay decoupled and independently scalable;
  requires operational investment in outbox relaying and message bus
  infrastructure.
- **Alternatives considered**: Synchronous request/response with server-side
  polling loops (rejected: ties up threads, worse scaling under scan-heavy
  load); direct database-to-database triggers across modules (rejected:
  breaks module autonomy and schema ownership).

---

### ADR-0014: Standalone, framework-free contracts package
- **Date**: Project inception
- **Status**: Accepted
- **Context**: The frontend and the eventual ASP.NET Core backend must agree
  on shapes without the frontend depending on backend tooling or vice versa.
- **Decision**: Extract all cross-boundary types into `packages/contracts`
  (`@asap/contracts`), a private workspace package with zero runtime
  dependencies, organized per bounded context
  (`auth`, `workspace`, `project`, `mission`, `scan`, `finding`,
  `remediation`, `automation`, `security`, `quality`, `ai`, `seo`, `release`,
  `reports`, `notifications`, `search`, `team`, `settings`, `common`).
- **Consequences**: A single, framework-agnostic source of truth that can be
  mirrored into C# DTOs (`docs/14-backend-roadmap.md` §14.2) without the
  backend needing to consume TypeScript directly; versioned independently
  per `docs/17-release-process.md` §17.1.
- **Alternatives considered**: Defining types only inside `src/shared/types`
  (rejected: conflates frontend-internal types with the actual
  backend-boundary contract, making it harder to reason about what is
  actually a wire contract); OpenAPI-first with generated TS types
  (deferred: viable once a real API exists, but contracts must exist before
  the API does, in this project's sequencing).

---

### ADR-0015: ASP.NET Core as the backend implementation target
- **Date**: Backend roadmap definition
- **Status**: Accepted (target architecture; not yet implemented)
- **Context**: The team needs a backend platform with strong background
  processing, mature ORM/migrations, and straightforward enterprise
  deployment, consistent with the sample data's own technology framing
  (`framework: "ASP.NET Core 9"` in `src/services/dataset.ts`).
- **Decision**: Target ASP.NET Core (.NET 8/9 LTS) with a modular-monolith-
  leaning, bounded-context-per-module solution structure
  (`docs/14-backend-roadmap.md` §14.2), minimal APIs, EF Core, and
  `BackgroundService` workers.
- **Consequences**: Strong alignment with enterprise buyer expectations
  (Windows/Azure-friendly, .NET-skilled hiring pool); requires a
  `Asap.Contracts.*` translation layer from `packages/contracts` (ADR-0014).
- **Alternatives considered**: Node.js/NestJS backend (rejected: would allow
  sharing `packages/contracts` types directly, but loses ASP.NET Core's
  background-worker and enterprise-deployment maturity valued for this
  product category); Java/Spring Boot (rejected: comparable capability, but
  less alignment with the target enterprise buyer's existing stack).

---

### ADR-0016: Multi-tenant isolation by `tenantId`
- **Date**: Backend roadmap definition
- **Status**: Accepted (target architecture; not yet implemented)
- **Context**: The platform serves multiple customer organizations from a
  shared deployment and must guarantee no cross-tenant data leakage.
- **Decision**: Every tenant-scoped aggregate carries a `tenant_id` column;
  isolation is enforced redundantly at the application layer (EF Core global
  query filters keyed off an injected `ITenantContext`) and at the database
  layer (PostgreSQL Row-Level Security policies), as detailed in
  `docs/14-backend-roadmap.md` §14.4.
- **Consequences**: Defense-in-depth against the most severe class of SaaS
  data-leak bug; adds a mandatory tenant-context requirement to every
  request path and worker message.
- **Alternatives considered**: Database-per-tenant (rejected for the default
  tier: high operational overhead at the target customer scale; may still be
  offered as an isolated-tenant tier for the largest/most regulated
  customers); application-layer-only filtering without RLS (rejected: single
  point of failure if a query filter is ever bypassed).
