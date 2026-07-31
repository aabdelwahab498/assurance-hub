# 00 — Platform Overview

## What this is

The **AI Software Assurance Platform** ("ASAP") is an enterprise SaaS product that
unifies test automation, application security, SEO/technical health, AI-assisted
root-cause analysis and fix generation, and release-readiness governance into a
single workspace-centric surface. The repository documented here (`tanstack_start_ts`,
see `package.json`) is the **frontend only**: a TanStack Start / TanStack Router
React application, currently backed by in-memory, deterministic mock adapters
(`src/services/**/dataset.ts`) so the UI can be developed and demoed end to end
before an ASP.NET Core backend exists. Every service is expressed as a TypeScript
interface first (`*Service` types) so the eventual HTTP backend can be dropped in
without touching a single route or feature component.

The application root is declared in `src/routes/__root.tsx`, and the router
currently resolves **112 route files** under `src/routes` (see the module map
below and the full inventory in `docs/03-user-journeys.md`).

## Module map

The product is organized as ten user-facing modules plus platform-wide chrome
(navigation, notifications, search) supplied by `src/shared` and `src/components`.

```text
Home / Copilot        src/features/home        route: /                (routes/index.tsx)
Dashboard              src/features/dashboard   route: /dashboard       (routes/dashboard.tsx)
Projects               src/features/projects    route: /projects, /projects/$projectId
Automation             src/features/automation  route: /automation/*    (14 sub-routes)
Security               src/features/security    route: /security/*      (19 sub-routes)
Quality                src/features/quality     route: /quality
AI Security &
  Fix Center           src/features/ai-security route: /ai-analysis, /fix-center
SEO                    src/features/seo         route: /seo/*           (16 sub-routes)
Release Readiness      src/features/release     route: /release/*       (19 sub-routes)
Remediation            src/features/remediation route: /remediation/*   (14 sub-routes)
Reports                src/features/reports     route: /reports
Team                   src/features/team        route: /team
Settings               src/features/settings    route: /settings
```

Each module owns:
- a route subtree in `src/routes/<module>` (or a single top-level `.tsx` file for
  single-page modules such as `dashboard.tsx`, `quality.tsx`, `reports.tsx`,
  `team.tsx`, `settings.tsx`, `fix-center.tsx`, `ai-analysis.tsx`),
- a feature package in `src/features/<module>` with `pages/`, `components/`, and
  a `queries.ts` that wires TanStack Query around a typed service,
- a service contract and in-memory dataset in `src/services/<module>/` (`types.ts`,
  `dataset.ts`, `index.ts`) — Automation, Security, Remediation (AI Fix Center core
  domain), Release, Reports, AI Security, Quality, SEO, Team and Platform Settings
  each have their own folder; Home, Dashboard, Projects and Auth have flatter
  single-file services (`homeService`-style modules under `src/services/home/*`,
  `src/services/dashboardService.ts`, `src/services/projectService.ts`,
  `src/services/authService.ts`).

Route grouping is enforced with shared layout routes: `src/routes/automation/route.tsx`,
`src/routes/security/route.tsx`, `src/routes/release/route.tsx`,
`src/routes/remediation/route.tsx`, and `src/routes/seo/route.tsx` each render the
module's persistent sub-navigation shell around their child routes.

## Tech stack

- **Framework**: TanStack Start (`@tanstack/react-start`) on Vite, with
  TanStack Router file-based routing (`@tanstack/router-plugin`) and TanStack
  Query (`@tanstack/react-query`) for all data fetching/caching.
- **Language**: TypeScript, strict mode (see `packages/contracts/tsconfig.json`
  and root `tsconfig.json`).
- **UI**: Radix UI primitives + a shadcn-style component layer under
  `src/components` (per `components.json`), Tailwind CSS v4 (`@tailwindcss/vite`).
- **Forms/validation**: `@hookform/resolvers`, plus validators under
  `src/shared/validators`.
- **Package manager/runtime**: Bun (`bunfig.toml`, `bun.lock`).
- **Testing/linting**: ESLint (`eslint.config.js`), Prettier (`.prettierrc`).

## Repository layout

```text
tanstack_start_ts/
├── packages/
│   └── contracts/              @asap/contracts — reserved workspace package for
│                                shared wire contracts once they are promoted out
│                                of src/services/*/types.ts into a versioned,
│                                publishable package consumed by both the
│                                frontend and the future ASP.NET Core API project.
│                                Currently a scaffold (package.json + tsconfig.json)
│                                with no emitted code — see docs/05-system-architecture.md.
├── public/                     Static assets.
├── src/
│   ├── routes/                 112 file-based route modules (TanStack Router).
│   │   ├── automation/         Automation Center routes + route.tsx shell.
│   │   ├── projects/           Projects list + project detail.
│   │   ├── release/            Release Readiness routes + route.tsx shell.
│   │   ├── remediation/        AI Remediation Center routes + route.tsx shell.
│   │   ├── security/           Security Operations Center routes + route.tsx shell.
│   │   └── seo/                SEO Intelligence routes + route.tsx shell.
│   ├── features/               One folder per module: pages, components, queries.ts.
│   ├── services/                Typed service contracts + in-memory datasets.
│   │   ├── ai-security/, automation/, quality/, release/, remediation/,
│   │   │   reports/, security/, seo/, team/, platform-settings/  (types.ts, dataset.ts, index.ts)
│   │   ├── core/                Cross-cutting jobs, notifications, repository helpers.
│   │   ├── home/                Home/Copilot service contracts + actions.
│   │   ├── http.ts              THE swap point — simulated transport today,
│   │   │                        fetch() against the ASP.NET Core API tomorrow.
│   │   ├── types.ts             Legacy/shared service-layer primitives (Project, etc.)
│   │   │                        predating the shared/types split.
│   │   ├── dataset.ts           Root-level in-memory Project dataset.
│   │   ├── authService.ts, projectService.ts, dashboardService.ts
│   │   └── index.ts             Barrel export for the above.
│   └── shared/                  Cross-module kernel.
│       ├── enums/index.ts       Canonical platform enums (Severity, UserRole, ...).
│       ├── types/core.ts        Transport primitives (ID, Paginated, QueryParams, ...).
│       ├── types/domain.ts      Canonical domain models (Workspace, Project, Finding, ...).
│       ├── services/registry.ts The DI seam: registerService/getService.
│       ├── services/contracts.ts Cross-cutting service interfaces (Notification,
│       │                        Search, Audit, Export, Upload, ...).
│       ├── components/, layouts/, hooks/, contexts/, providers/, icons/,
│       │   constants/, mocks/, tokens/, utils/, validators/
└── docs/                        This documentation set.
```

## How to read this documentation set

The set is organized as twenty numbered documents, `00` through `19`. This batch
(Phase 7, part 1) delivers `00`–`05`; the remaining slots are produced by parallel
workstreams and are reserved as follows:

```text
00  Overview                  (this document)              — start here
01  Product vision            personas, principles, non-goals
02  Business flows            Mermaid sequence/flow diagrams of core scenarios
03  User journeys             per-persona route-by-route walkthroughs
04  Domain model              aggregates, entities, value objects, state machines
05  System architecture       layered architecture, DI registry, target backend
06-19  Reserved for sibling workstreams: module-by-module deep dives (Automation,
       Security, AI Security & Fix Center, SEO, Release Readiness, Remediation,
       Reports, Team & Settings), API contract specification derived from
       src/services/*/types.ts, testing and quality strategy, accessibility and
       i18n review, non-functional requirements, migration/cutover plan from
       in-memory adapters to the ASP.NET Core API, security and compliance
       posture, glossary, and open questions/risk register.
```

Recommended reading order for a new engineer: `00` → `01` → `04` (domain model)
→ `05` (architecture) → `02` (flows) → `03` (journeys), then the module deep dive
for the area you are working on (06–19).

Recommended reading order for a new backend engineer implementing the ASP.NET Core
API: `05` → `04` → the relevant `src/services/<module>/types.ts` file directly,
since those interfaces are the literal contract the API must satisfy.
