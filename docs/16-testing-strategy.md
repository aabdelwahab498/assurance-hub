# 16. Testing Strategy

## 16.1 Test pyramid

| Layer | Scope | Tooling | Example targets |
|---|---|---|---|
| Unit | Pure functions: services, `src/shared/utils/*`, `src/shared/validators/*`, dataset generators | `bunx vitest run` | `src/shared/utils/mappings.ts`, `src/shared/utils/format.ts`, `src/shared/validators/index.ts`, `src/services/core/jobs.ts` phase transitions |
| Component | React components in isolation, `src/shared/components/*`, feature page fragments | Vitest + Testing Library | `ActionButton` permission gating, `src/shared/components/panels.tsx`, `page-state.tsx` empty/error states |
| Integration | A feature module wired to its registered service (in-memory adapter), through the registry | Vitest + Testing Library, `registerServices` test doubles | e.g. Security dashboard page against `securityDashboardService` |
| Contract | Frontend adapters and (once built) backend DTOs both satisfy `packages/contracts/*` | Type-level assertions (`tsgo`) + runtime schema checks (zod schemas mirrored in `src/shared/validators`) + `Asap.Contracts.Tests` on the backend | Every `src/services/<module>/index.ts` export checked against its `packages/contracts/<context>/services.ts` interface |
| End-to-end | Full user journeys through the routed app | Playwright | See §16.3 |
| Accessibility | WCAG conformance on key routes | `@axe-core/playwright` inside the E2E suite | Copilot Home `/`, `/dashboard`, `/release/accessibility`, `/security` |
| Visual regression | Pixel/DOM snapshot diffing on stable, data-deterministic pages | Playwright snapshot testing | Dashboard cards, release readiness gauge, dark theme surfaces |

## 16.2 Contract tests against `packages/contracts`

`packages/contracts/<context>/{models,dtos,commands,queries,events,services}.ts`
is the single source of truth for shapes. Contract tests assert:

- Every service exported from `src/services/<module>/index.ts` implements the
  corresponding interface in `packages/contracts/<context>/services.ts` (or
  `src/shared/services/contracts.ts` for cross-cutting concerns) — a TypeScript
  structural check enforced by `tsgo`, no `any` escape hatches.
- Runtime payloads produced by the in-memory adapters validate against the
  zod schemas in `src/shared/validators` for any form-adjacent payload.
- When the backend exists, `Asap.Contracts.Tests` deserializes fixture JSON
  generated from `packages/contracts` TypeScript types (via a shared
  fixture/JSON-schema export step) and asserts the C# DTOs round-trip
  identically — catching drift before it reaches the frontend.

## 16.3 End-to-end journeys (Playwright)

Journeys are organized by persona/route, matching `docs/03-user-journeys.md`:

| Journey | Entry route | Key assertions |
|---|---|---|
| Sign in and land on Copilot Home | `/auth` → `/` | Session established, home widgets render from `homeService` |
| Switch to metrics dashboard | `/` → `/dashboard` | Metric cards, trend charts populate |
| Investigate a project | `/projects` → `/projects/$projectId` | Project detail tabs load without console errors |
| Triage a security finding | `/security` → finding detail → `/fix-center` | Finding to fix workspace handoff preserves context |
| Run and monitor automation | `/automation` → `/automation/runs.$runId` | Job phases advance through `JOB_PHASE_SEQUENCE` in the UI |
| Evaluate release readiness | `/release` → `/release/gates` → `/release/certificate` | Gate statuses aggregate correctly; certificate reflects gate state |
| Manage team and permissions | `/team` (via routes) | Role changes reflect in `ActionButton` visibility immediately |
| Configure platform settings | platform settings routes | API key create/revoke, audit log entries appear |

Each journey runs against a preview deployment with the in-memory adapters
during migration phases, and is re-run against the live API per phase exit
criteria in `docs/14-backend-roadmap.md`.

## 16.4 Accessibility testing

- Automated: `@axe-core/playwright` assertions injected into the E2E journeys
  above, run against both light and dark themes (dark-first per ADR-0004 in
  `docs/19-decision-log.md`).
- Manual: keyboard-only pass and screen-reader spot check on Copilot Home,
  Dashboard, and any newly added route, required before merge for
  navigation/interaction changes.
- The platform's own `/release/accessibility` module is dogfooded: its
  acceptance criteria (contrast, focus order, ARIA labeling) are applied to
  the platform's own UI, not only to customer-scanned targets.

## 16.5 Visual regression

Snapshot only deterministic, data-stable surfaces: pages backed by
`src/services/*/dataset.ts` deterministic generators (fixed seed, fixed
reference date) render identical output run-to-run, making them safe
snapshot targets. Snapshots are stored per theme (light/dark) and per
breakpoint (desktop, tablet). Any component library change under
`src/shared/components` triggers a full snapshot re-run before merge.

## 16.6 Performance budgets

| Metric | Budget | Enforcement |
|---|---|---|
| Largest Contentful Paint (Copilot Home) | < 2.0s on staging | Playwright + Lighthouse CI on preview deploys |
| Time to Interactive (Dashboard) | < 2.5s | Lighthouse CI |
| JS bundle size (initial route chunk) | < 250KB gzipped | Build-time bundle size check in CI |
| API P95 latency (Gateway) | < 400ms for read endpoints, < 1.5s for command endpoints | Backend load tests + production SLO alerting |
| Job phase update latency (SSE) | < 2s from worker state change to UI update | Integration test against `Asap.Workers.*` |

## 16.7 Test data strategy

- All feature modules ship a deterministic dataset generator
  (`src/services/*/dataset.ts`) using seeded pseudo-random generation
  (`seededSeries`, fixed reference date `Date.UTC(2026, 6, 30)` in
  `src/services/dataset.ts`) — no `Math.random()`, no wall-clock dependence,
  so tests and demos are fully reproducible.
- Unit/component/integration tests import these generators directly rather
  than hand-rolling fixtures, keeping test data and demo data in sync by
  construction.
- E2E tests seed a dedicated test tenant against the real backend (once
  live) using the same shapes, generated via a backend-side port of the
  same deterministic seeding approach, so E2E assertions can be written
  once and reused whether the target is in-memory or live API.
- Sensitive-looking data (member emails, org names) in generators is
  clearly fictitious (e.g. `northwind.io`) and must remain so — never seed
  with real customer-derived data.

## 16.8 CI gates and coverage thresholds

- Merge is blocked unless: lint, typecheck (`tsgo`), unit, component, and
  contract tests pass; E2E smoke subset passes on the preview deployment.
- Coverage thresholds (enforced in CI, not aspirational): 85% lines/branches
  on `src/shared/utils`, `src/shared/validators`, `src/services/*` service
  modules; 70% on components; E2E journey coverage tracked as "journeys
  green" rather than a percentage.
- Full Playwright suite (including accessibility and visual regression) runs
  on merge to the integration branch and nightly on staging.

## 16.9 Dogfooding the platform's own quality gates

The AI Software Assurance Platform ships its own Release Readiness Center,
quality gates, and accessibility auditing. The platform's engineering process
applies these same gate concepts to itself: the CI gates in §16.8 are the
literal implementation of a "quality gate" and "release readiness" check for
this repository, and the accessibility/performance budgets above are the same
categories of checks the product runs against customer applications. Any gap
between what the platform can assess for customers and what the platform's
own CI enforces on itself is treated as a product credibility bug, not just a
process gap.
