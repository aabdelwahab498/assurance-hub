# 07 — Routing Inventory

Routing uses TanStack Start / TanStack Router file-based routing, as
documented in `src/routes/README.md`: every `.tsx` file under `src/routes`
defines a route; `__root.tsx` is the only app shell; `routeTree.gen.ts` is
generated and never hand-edited.

## 1. File-based routing conventions

| File pattern | Resulting URL | Notes |
| --- | --- | --- |
| `index.tsx` | `/` | Index route for a directory |
| `about.tsx` | `/about` | Static segment |
| `users/index.tsx` | `/users` | Index route inside a directory |
| `users/$id.tsx` | `/users/:id` | Dynamic segment — bare `$`, no curly braces |
| `posts/{-$category}.tsx` | `/posts/:category?` | Optional dynamic segment |
| `files/$.tsx` | `/files/*` | Splat route, read via `Route.useParams()._splat` |
| `foo/route.tsx` | `/foo` (layout) | Layout route rendering an `<Outlet />`-bearing feature layout for all `foo/*` children |
| `__root.tsx` | app shell | Wraps every page; owns `<html>`, fonts, global providers, `NotFoundComponent`, `ErrorComponent` |

In this codebase, module layout routes are implemented as `<module>/route.tsx`
(e.g. `automation/route.tsx`, `remediation/route.tsx`, `security/route.tsx`,
`seo/route.tsx`, `release/route.tsx`), each following the identical shape:

```tsx
export const Route = createFileRoute("/automation")({
  component: () => (
    <AppShell>
      <AutomationLayout />
    </AppShell>
  ),
});
```

`AppShell` (`src/components/layout/app-shell.tsx`) supplies the persistent
sidebar/topbar chrome; the feature `*Layout` component (e.g.
`AutomationLayout`, `SecurityLayout`) renders the module's internal
tab/sub-navigation and an `<Outlet />` for its child routes. Top-level
single-page routes (`dashboard.tsx`, `quality.tsx`, `reports.tsx`,
`team.tsx`, `settings.tsx`, `fix-center.tsx`, `ai-analysis.tsx`) wrap their
feature page directly in `<AppShell>` without an intermediate layout route.

Dynamic segments in use: `projects/$projectId.tsx`
(`/projects/:projectId`), `automation/cases.$caseId.tsx`
(`/automation/cases/:caseId`), `automation/runs.$runId.tsx`
(`/automation/runs/:runId`), `security/vulnerabilities.$findingId.tsx`
(`/security/vulnerabilities/:findingId`). Each reads its param via
`Route.useParams()` and passes it as a prop to the corresponding detail page
component (`ProjectDetailPage`, `CaseDetailPage`, `RunDetailPage`,
`VulnerabilityDetailPage`).

## 2. Search-param contracts

Routes that accept query-string state declare a typed `validateSearch`. The
one explicit example in the codebase is `automation/cases.tsx`:

```ts
validateSearch: (search: Record<string, unknown>): { suiteId?: string } => ({
  suiteId: typeof search.suiteId === "string" ? search.suiteId : undefined,
}),
```

consumed via `Route.useSearch()` inside the route component and forwarded to
`TestCasesPage` as `suiteId`. This is the sanctioned pattern for any route
that needs shareable/bookmarkable filter state, for example the intended
contract for the findings explorer:

```
/remediation/findings?severity=critical,high&status=open
```

New search-param contracts must follow the same shape: a typed
`validateSearch` returning a plain object of optional primitives/arrays,
consumed with `Route.useSearch()`, and passed down as page props rather than
read ad hoc from `window.location`.

## 3. Page state coverage

Every data-bound feature page composes `PageState`
(`src/shared/components/page-state.tsx`), which enforces this state machine:
**offline → permission → loading → error → empty → content**. "Page states
supported" in the tables below means the states a given route's feature page
wires through `PageState` (all four data states plus the permission gate are
available on every route unless noted).

## 4. Route inventory by module

Permissions come from `Permission` in `src/shared/enums/index.ts` and are
enforced inside feature pages/actions via `PageState`'s `permission` prop and
`ActionButton`'s `permission` prop (see `src/shared/components/page-state.tsx`
and `action-button.tsx`), not as a router-level guard — TanStack Start route
files here do not define `beforeLoad` guards; access control is rendered,
not routed.

### 4.1 Platform / top level

| Path | Route file | Feature component | Purpose | Permission | Page states |
| --- | --- | --- | --- | --- | --- |
| `/` | `index.tsx` | `HomePage` (`features/home`) | AI copilot home / entry surface | none | loading, empty, error |
| `/dashboard` | `dashboard.tsx` | `DashboardPage` (`features/dashboard`) | Executive KPI dashboard | none | loading, empty, error |
| `/quality` | `quality.tsx` | `features/quality` page | Code quality module | none | loading, empty, error |
| `/ai-analysis` | `ai-analysis.tsx` | `features/ai-security` AI analysis page | AI-generated recommendations | `fix:approve` (accept/dismiss actions) | loading, empty, error, permission (actions) |
| `/fix-center` | `fix-center.tsx` | `FixCenterPage` (`features/ai-security`) | AI fix plan review/approval | `fix:apply`, `fix:approve` (actions) | loading, empty, error, permission (actions) |
| `/reports` | `reports.tsx` | `features/reports` page | Cross-module report catalogue | `report:read` / `report:export` | loading, empty, error, permission |
| `/team` | `team.tsx` | `features/team` module page | Team/member/role management | `team:manage` (mutations) | loading, empty, error, permission |
| `/settings` | `settings.tsx` | `SettingsModule` (`features/settings`) | Platform settings hub | `settings:manage`, `integration:manage` | loading, empty, error, permission |
| `/auth` | `auth.tsx` | inline form (no feature-module page) | Sign in | none | loading (submit), error (form) |
| `/projects` | `projects/index.tsx` | `features/projects` list page | Project list | `project:read` | loading, empty, error, permission |
| `/projects/:projectId` | `projects/$projectId.tsx` | `ProjectDetailPage` (`features/projects`) | Project detail | `project:read` / `project:write` (edits) | loading, empty, error, permission |

### 4.2 Automation (`/automation/*`)

Layout route: `automation/route.tsx` → `AutomationLayout`. Permission on
write/delete actions is `execution:run`, `execution:cancel`, or
`project:delete` (test-plan deletion, per `plans-page.tsx`) depending on
action; read access has no gate.

| Path | Route file | Feature component | Purpose |
| --- | --- | --- | --- |
| `/automation` | `index.tsx` | Automation overview | Module landing/summary |
| `/automation/ai-generator` | `ai-generator.tsx` | AI Test Generator | AI-assisted test authoring |
| `/automation/artifacts` | `artifacts.tsx` | Artifacts | Run artifact browser |
| `/automation/browsers` | `browsers.tsx` | Browser Lab | Browser matrix management |
| `/automation/cases` | `cases.tsx` (search: `suiteId?`) | Test Cases (`cases-page.tsx`) | Test case list, filterable by suite |
| `/automation/cases/:caseId` | `cases.$caseId.tsx` | Test Case Workspace (`case-detail-page.tsx`) | Step-by-step case authoring |
| `/automation/devices` | `devices.tsx` | Device Lab | Device matrix management |
| `/automation/environments` | `environments.tsx` | Environments | Test environment registry |
| `/automation/plans` | `plans.tsx` | Test Plans (`plans-page.tsx`) | Test plan CRUD; delete gated by `project:delete` |
| `/automation/queue` | `queue.tsx` | Execution Queue | Live run queue |
| `/automation/reports` | `reports.tsx` | Automation Reports | Automation-specific reports |
| `/automation/runs` | `runs.tsx` | Test Runs | Run history list |
| `/automation/runs/:runId` | `runs.$runId.tsx` | Execution Console (`run-detail-page.tsx`) | Live console/log/artifact view of one run |
| `/automation/schedules` | `schedules.tsx` | Schedules | Scheduled run configuration |
| `/automation/settings` | `settings.tsx` | Automation Settings | Module configuration |
| `/automation/suggestions` | `suggestions.tsx` | AI Suggestions | AI test-improvement suggestions |
| `/automation/suites` | `suites.tsx` | Test Suites | Suite management |

All list routes support loading, empty, error and permission states through
`PageState`; the two detail routes (`cases/:caseId`, `runs/:runId`) render
inside `WorkspaceLayout`/`ConsoleLayout` respectively with the same state
coverage plus a not-found empty state for an unknown id.

### 4.3 Release Readiness (`/release/*`)

Layout route: `release/route.tsx` → module layout. All routes are read
surfaces except approvals (`fix:approve`) and settings/policies
(`settings:manage`).

| Path | Route file | Purpose |
| --- | --- | --- |
| `/release` | `index.tsx` | Release Readiness Center overview |
| `/release/accessibility` | `accessibility.tsx` | Accessibility readiness |
| `/release/approvals` | `approvals.tsx` | Approval workflow (`fix:approve`) |
| `/release/assessments` | `assessments.tsx` | Release assessments |
| `/release/blocking` | `blocking.tsx` | Blocking issues panel |
| `/release/business` | `business.tsx` | Business validation |
| `/release/certificate` | `certificate.tsx` | Release certificate |
| `/release/checklist` | `checklist.tsx` | Deployment checklist |
| `/release/compare` | `compare.tsx` | Version comparison |
| `/release/compliance` | `compliance.tsx` | Compliance readiness |
| `/release/evidence` | `evidence.tsx` | Release evidence |
| `/release/gates` | `gates.tsx` | Quality gates |
| `/release/history` | `history.tsx` | Release history |
| `/release/performance` | `performance.tsx` | Performance readiness |
| `/release/pipeline` | `pipeline.tsx` | Release validation pipeline |
| `/release/policies` | `policies.tsx` | Release policies (`settings:manage`) |
| `/release/reports` | `reports.tsx` | Release reports |
| `/release/risks` | `risks.tsx` | Release risk assessment |
| `/release/score` | `score.tsx` | Readiness score breakdown |
| `/release/seo` | `seo.tsx` | SEO readiness (release view) |
| `/release/settings` | `settings.tsx` | Release settings (`settings:manage`) |

Page states: loading, empty, error and permission via `PageState`, consistent
with every other module.

### 4.4 Remediation (`/remediation/*`)

Layout route: `remediation/route.tsx` → `RemediationLayout`. Fix-apply actions
gated by `fix:apply` / `fix:approve`.

| Path | Route file | Purpose |
| --- | --- | --- |
| `/remediation` | `index.tsx` | AI Remediation Center overview |
| `/remediation/diff` | `diff.tsx` | Diff viewer |
| `/remediation/explanations` | `explanations.tsx` | AI explanations |
| `/remediation/explorer` | `explorer.tsx` | Issue explorer |
| `/remediation/findings` | `findings.tsx` | Unified findings — target for `severity`/`status` search-param contract |
| `/remediation/fix` | `fix.tsx` | Fix workspace (`fix:apply`) |
| `/remediation/impact` | `impact.tsx` | Impact analysis |
| `/remediation/patch` | `patch.tsx` | Patch generator (`fix:apply`) |
| `/remediation/regression` | `regression.tsx` | Regression check |
| `/remediation/related` | `related.tsx` | Related findings |
| `/remediation/risk` | `risk.tsx` | Risk analysis |
| `/remediation/roadmap` | `roadmap.tsx` | AI roadmap |
| `/remediation/root-cause` | `root-cause.tsx` | Root cause analysis |
| `/remediation/source` | `source.tsx` | Source explorer |
| `/remediation/verification` | `verification.tsx` | Verification |

### 4.5 Security Operations Center (`/security/*`)

Layout route: `security/route.tsx` → `SecurityLayout`. Read access is
`security:read`; triage/remediation actions are `security:triage` /
`fix:apply`.

| Path | Route file | Purpose |
| --- | --- | --- |
| `/security` | `index.tsx` | Security Operations Center overview |
| `/security/api` | `api.tsx` | API security |
| `/security/assets` | `assets.tsx` | Asset inventory |
| `/security/attack-surface` | `attack-surface.tsx` | Attack surface mapping |
| `/security/authentication` | `authentication.tsx` | Authentication security |
| `/security/authorization` | `authorization.tsx` | Authorization security |
| `/security/cloud` | `cloud.tsx` | Cloud security posture |
| `/security/compliance` | `compliance.tsx` | Compliance posture |
| `/security/configuration` | `configuration.tsx` | Configuration security |
| `/security/containers` | `containers.tsx` | Container security |
| `/security/dependencies` | `dependencies.tsx` | Dependency scanning |
| `/security/evidence` | `evidence.tsx` | Evidence repository |
| `/security/exceptions` | `exceptions.tsx` | Risk exceptions |
| `/security/network` | `network.tsx` | Network security |
| `/security/policies` | `policies.tsx` | Security policies |
| `/security/remediation` | `remediation.tsx` | Security remediation tracking |
| `/security/reports` | `reports.tsx` | Security reports |
| `/security/scans` | `scans.tsx` | Scan management |
| `/security/secrets` | `secrets.tsx` | Secret scanning |
| `/security/vulnerabilities` | `vulnerabilities.index.tsx` | Vulnerability Explorer (`vulnerabilities-page.tsx`) |
| `/security/vulnerabilities/:findingId` | `vulnerabilities.$findingId.tsx` | Finding Detail (`vulnerability-detail-page.tsx`) |
| `/security/web` | `web.tsx` | Web application security |

### 4.6 SEO Intelligence (`/seo/*`)

Layout route: `seo/route.tsx` → `SeoLayout`. All read (`report:read`-class);
no destructive actions identified.

| Path | Route file | Purpose |
| --- | --- | --- |
| `/seo` | `index.tsx` | SEO Intelligence overview |
| `/seo/accessibility` | `accessibility.tsx` | Accessibility audit |
| `/seo/advisor` | `advisor.tsx` | Optimization advisor |
| `/seo/ai-readiness` | `ai-readiness.tsx` | AI/LLM readiness |
| `/seo/audits` | `audits.tsx` | Audit history |
| `/seo/competitors` | `competitors.tsx` | Competitor analysis |
| `/seo/content` | `content.tsx` | Content scoring |
| `/seo/crawlability` | `crawlability.tsx` | Crawlability |
| `/seo/indexability` | `indexability.tsx` | Indexability |
| `/seo/linking` | `linking.tsx` | Internal/external linking |
| `/seo/media` | `media.tsx` | Media optimization |
| `/seo/performance` | `performance.tsx` | Performance |
| `/seo/reports` | `reports.tsx` | SEO reports |
| `/seo/schema` | `schema.tsx` | Structured data/schema |
| `/seo/settings` | `settings.tsx` | Module settings (`settings:manage`) |
| `/seo/tasks` | `tasks.tsx` | Task board |
| `/seo/technical` | `technical.tsx` | Technical SEO |
| `/seo/trends` | `trends.tsx` | Trend charts |
| `/seo/visibility` | `visibility.tsx` | Search visibility |
| `/seo/vitals` | `vitals.tsx` | Core Web Vitals |

## 5. Navigation and command-palette registry

### 5.1 `src/components/layout/nav-items.ts`

Exports `NavItem { label; to; icon: LucideIcon; volume: number; shortcut?: string }`
and the ordered `navItems` array that drives the persistent sidebar in
`AppShell`. `volume` groups items into visual sidebar tiers (1 = primary
platform links, 5 = administrative/reporting tail); `shortcut` binds a
keyboard shortcut string (e.g. `"G H"`, `"G D"`) shown in the UI and wired to
the command palette. Top-level entries: Home (`/`), Dashboard (`/dashboard`),
Projects (`/projects`), Automation (`/automation`), Security (`/security`),
Quality (`/quality`), AI Analysis (`/ai-analysis`), Fix Center
(`/fix-center`), Remediation (`/remediation`), SEO Intelligence (`/seo`),
Release (`/release`), Reports (`/reports`), Team (`/team`), Settings
(`/settings`).

### 5.2 `src/components/layout/page-registry.ts`

Exports `PageEntry { path; label; group; keywords }` and the flat
`pageRegistry` array — one entry per navigable route, covering every leaf
route enumerated in section 4 (roughly 130 entries). The file's own comment
describes it as "the single source of truth for global search and the
command palette... kept in sync with every `createFileRoute` path." `group`
matches the module name shown in the palette (`Platform`, `Automation`,
`Release Readiness`, `Remediation`, `Security`, `SEO Intelligence`, etc.);
`keywords` is a lower-cased search string combining the label and the route
segments, used for fuzzy matching in the command palette/global search
implementation. Any new route added under `src/routes` must have a
corresponding `PageEntry` added here to remain discoverable.
