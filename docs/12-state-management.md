# 12. State Management — Client State Architecture

Source of truth: `src/features/*/queries.ts`, `src/stores/ui-store.ts`,
`src/shared/hooks/use-entity-table.ts`, `src/shared/hooks/use-query-state.ts`,
`src/shared/hooks/use-local-storage.ts`, `src/shared/hooks/use-jobs.ts`,
`src/shared/hooks/use-notifications.ts`, `src/shared/constants/index.ts`
(`STORAGE_KEYS`, `QUERY_KEYS`, `PAGINATION`), `src/services/core/jobs.ts`,
`src/services/core/notifications.ts`, and `src/shared/components/page-state.tsx`.

This document is FROZEN-repository documentation: every convention below
describes what the current code already does, plus the explicit rules that
must hold when the mock services are replaced by an ASP.NET Core API.

## 12.1 Overview: four state systems, one rule each

The frontend deliberately partitions state into four systems, each with a
single owner and a single responsibility. No page is permitted to duplicate
data across systems (e.g., caching a TanStack Query result into Zustand):

| System | Owns | Library | Persisted? |
|---|---|---|---|
| Server-state cache | Every value that originates from a service contract (`@/services/*`) | TanStack Query (`@tanstack/react-query`) | In-memory only (query cache), not persisted across reloads |
| UI/global preference state | Cross-page UI chrome preferences | Zustand (`src/stores/ui-store.ts`) | `localStorage` via `zustand/persist`, partial |
| URL/search-param state | Anything a user should be able to bookmark, share, or navigate back to (filters, tabs, wizard step, selected id) | Router search params + `src/shared/hooks/use-query-state.ts` composables | URL only |
| Local table/view preferences | Per-table column visibility, widths, and saved filters | `useLocalStorage` keyed per table | `localStorage`, keyed by table `key` |

## 12.2 TanStack Query as the server-state cache

### 12.2.1 Query key conventions per module

Every `src/features/<module>/queries.ts` file exports `queryOptions(...)`
factories (never bare `useQuery` calls scattered through components) so the
query key, `queryFn`, and cache behavior for an entity are defined exactly
once and imported everywhere that entity is needed (including for
`setQueryData` after a mutation).

Two key-naming conventions coexist in the codebase today:

**Convention A — helper-generated namespaced arrays** (`src/features/ai-security/queries.ts`):

```ts
const key = (...parts: unknown[]) => ["ai-security", ...parts];

export const aiOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => aiDashboardService.getOverview(range) });

export const investigationDetailQuery = (id: ID) =>
  queryOptions({
    queryKey: key("investigation", id, "detail"),
    queryFn: () => investigationService.detail(id),
    enabled: Boolean(id),
  });
```

**Convention B — literal arrays per query** (`src/features/automation/queries.ts`):

```ts
export const automationOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({
    queryKey: ["automation", "overview", range],
    queryFn: () => automationDashboardService.getOverview(range),
    staleTime: 30_000,
  });

export const runQuery = (id: string) =>
  queryOptions({ queryKey: ["automation", "run", id], queryFn: () => executionService.getRun(id) });
```

Both conventions share the same shape and must keep sharing it:
`[moduleNamespace, resource, ...identifiers/params]`. This is what makes
`invalidateQueries({ queryKey: [moduleNamespace] })` a safe, broad
invalidation and `queryClient.setQueryData(someQuery(id).queryKey, ...)` a
safe, precise optimistic write — the key is always derived from the same
factory the component used to read the data, never re-typed by hand.

`QUERY_KEYS` (`src/shared/constants/index.ts`) additionally centralizes the
handful of *cross-module* root keys that more than one feature/module reads
(`projects`, `dashboard`, `automation`, `notifications`, `activity`,
`audit`), so shared shell surfaces (notification bell, activity feed) don't
each invent their own root segment:

```ts
export const QUERY_KEYS = {
  projects: ["projects"] as const,
  dashboard: ["dashboard"] as const,
  automation: ["automation"] as const,
  notifications: ["notifications"] as const,
  activity: ["activity"] as const,
  audit: ["audit"] as const,
} as const;
```

Params objects (`QueryParams` — search/filters/sort/page) are passed as a
single object member of the key array (e.g., `key("investigations", params)`,
`["automation", "cases", params]`). This is intentional: TanStack Query
performs a structural (deep) equality check on key arrays, so two calls with
an equivalent `params` object (even a different reference) hit the same
cache entry, and any change to `page`, `filters`, `sortBy`, or `search`
naturally produces a new cache entry rather than silently reusing stale
data.

### 12.2.2 `staleTime` conventions

Most `queryOptions` factories omit `staleTime`, which means they inherit the
global `QueryClient` default (treated as immediately stale, refetch on
mount/focus) — the correct default for entity detail/list views where
freshness matters more than avoiding a refetch. Two deliberate exceptions
exist in `src/features/automation/queries.ts`:

| Query | `staleTime` / refetch behavior | Rationale |
|---|---|---|
| `automationOverviewQuery` | `staleTime: 30_000` | Dashboard aggregate metrics; a 30s window avoids refetch storms when a user bounces between automation pages without materially staling the numbers shown. |
| `queueQuery` | `refetchInterval: 15_000` | The execution queue is pseudo-realtime; polling every 15s stands in for a future push channel (§12.7) without requiring `staleTime` tuning — each poll always refetches regardless of staleness. |

Rule for new queries: set `staleTime` only for aggregate/overview endpoints
that are expensive to compute and tolerant of a short staleness window;
leave entity list/detail queries at the default so triage and approval
workflows never act on stale data without an explicit refetch.

### 12.2.3 Invalidation matrix

Mutations call `useMutation` inline in the page/component that owns the
action (there is no separate `mutations.ts` layer in this codebase — the
mutation function calls straight into the same service contract the reads
use), and invalidate or directly write the affected `queryOptions(...).queryKey`
in `onSuccess`. Representative matrix, drawn from actual call sites:

| Mutation (service call) | Component | Invalidates / writes |
|---|---|---|
| `homeService.startAnalysis` | `home-page.tsx` (`startMutation`) | Invalidates mission/home queries so the new mission appears |
| `homeService.cancelMission` | `home-page.tsx` (`cancelMutation`) | Invalidates the active mission query |
| `homeService.togglePinned` | `home-page.tsx` (`pinMutation`) | `client.invalidateQueries({ queryKey: ["home", "recent"] })` |
| `actionDispatcherService.dispatch` | `home-page.tsx` (`dispatchMutation`) | `client.invalidateQueries({ queryKey: ["home", "actions"] })` |
| Security settings update | `settings/pages/security-page.tsx` | `queryClient.setQueryData(securitySettingsQuery().queryKey, updated)` (direct cache write, no refetch) |
| Preferences update | `settings/pages/preferences-page.tsx` | `queryClient.setQueryData(preferencesQuery().queryKey, updated)` |
| Organization update | `settings/pages/organization-page.tsx` | `queryClient.setQueryData(organizationQuery().queryKey, updated)` |
| Notification matrix toggle | `settings/pages/notifications-page.tsx` | Optimistic `setQueryData` on `notificationMatrixQuery().queryKey`, reverted on error (see §12.2.4) |
| Role-permission matrix toggle | `team/pages/permissions-page.tsx` | Optimistic `setQueryData(["team", "permissions", "matrix"])`, then `invalidateQueries` on settle |
| Bulk role/status/remove | `team/pages/members-page.tsx` | `queryClient.invalidateQueries({ queryKey: ["team", "members"] })` |
| Release certificate action | `release/pages/certificate-page.tsx` | `invalidateQueries({ queryKey: ["release", "certificate", id] })` |
| Release criteria change | `release/pages/criteria-page.tsx` | `invalidateQueries({ queryKey: ["release", "criteria", family] })` |
| Release gate decision | `release/pages/gates-page.tsx` | `invalidateQueries({ queryKey: ["release", "gates", id] })` |
| Release approval / comment | `release/pages/approvals-page.tsx` | `invalidateQueries({ queryKey: ["release", "approvals", id] })` / `["release", "comments", id]` |
| Release pipeline retry | `release/pages/pipeline-page.tsx` | `invalidateQueries({ queryKey: ["release", "pipeline", id] })` |
| Security report generation | `security/pages/security-reports-page.tsx` | Invalidates both the report catalogue key and `["security", "reports"]` |
| SEO issue action (triage/assign/recheck) | `seo/pages/issue-actions.tsx` | `queryClient.invalidateQueries({ queryKey: ["seo"] })` (broad module-root invalidation) |
| Feature flag / quota / subscription change | `settings/pages/control-plane-page.tsx` | Direct `setQueryData` on the corresponding `queryOptions(...).queryKey` |

General rule: prefer `setQueryData` with the exact server response when the
mutation returns the full updated entity (avoids a network round trip and
guarantees the cache matches what the server just confirmed); prefer
`invalidateQueries` when the mutation's side effects are broader than the
single entity returned (e.g., a bulk action, or an action whose effect on
derived aggregates — counts, facets — cannot be computed on the client).

### 12.2.4 Optimistic updates

The notification matrix (`settings/pages/notifications-page.tsx`) and the
role-permission matrix (`team/pages/permissions-page.tsx`) are the two
optimistic-update reference implementations. Both follow the same
three-step TanStack Query pattern:

```ts
const toggle = useMutation({
  mutationFn: (input) => someService.update(input),
  onMutate: async (input) => {
    await queryClient.cancelQueries({ queryKey: someQuery().queryKey });
    const previous = queryClient.getQueryData(someQuery().queryKey);
    queryClient.setQueryData(someQuery().queryKey, (current) => applyOptimistically(current, input));
    return { previous };
  },
  onError: (_err, _input, context) => {
    if (context?.previous) queryClient.setQueryData(someQuery().queryKey, context.previous);
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: someQuery().queryKey }),
});
```

Rule: optimistic updates are permitted only for reversible, non-authorizing
UI-preference-shaped toggles (notification channel on/off, permission-matrix
cell — itself advisory per §11.10 and re-verified server-side). They must
never be used for state whose optimistic value could be observed and acted
upon before server confirmation in a way that matters for compliance or
security posture (see §12.9).

### 12.2.5 SSR / loader prefetch via `ensureQueryData`

No route loader in the current tree calls `queryClient.ensureQueryData` or
`prefetchQuery` today — routes render client-side and let the mounted
`useQuery` calls fetch on mount. This is the documented target pattern for
when server-rendering or route-level prefetch is introduced, expressed
against the exact `queryOptions(...)` factories that already exist:

```ts
// target pattern — route loader, not yet present in the codebase
export const Route = createFileRoute("/automation/runs")({
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(runsQuery({ page: 1, pageSize: 25 })),
  component: RunsPage,
});
```

Because every query is already expressed as a `queryOptions(...)` factory
with a stable key, adopting `ensureQueryData` at the router level requires
no change to the factories themselves — the loader and the component call
the identical function and therefore share the identical cache entry,
eliminating any prefetch/render key-mismatch risk.

## 12.3 The Zustand UI store

`src/stores/ui-store.ts` is the single global UI-preference store:

```ts
interface UiState {
  theme: "light" | "dark";
  sidebarCollapsed: boolean;
  commandOpen: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setCommandOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({ /* ... */ }),
    { name: "asap.ui", partialize: (s) => ({ theme: s.theme, sidebarCollapsed: s.sidebarCollapsed }) },
  ),
);
```

Rules that follow directly from this shape:

- `commandOpen` is intentionally excluded from `partialize` — a command
  palette must never re-open itself on reload; only durable chrome
  preferences (`theme`, `sidebarCollapsed`) survive a refresh.
- This store owns exactly three fields. Any new global cross-page UI toggle
  belongs here only if it is (a) not server data, (b) not URL-shareable
  state, and (c) genuinely global rather than page-scoped. Page-scoped UI
  toggles belong in local component state or `useLocalStorage`, not in
  `useUiStore`.
- The persisted key is `asap.ui`, distinct from the `STORAGE_KEYS` namespace
  in §12.5 — Zustand's `persist` middleware manages its own envelope
  (versioning, migration) independent of the plain-value keys the rest of
  the app writes directly to `localStorage`.

## 12.4 URL-as-state via search params and `useQueryState`

`src/shared/hooks/use-query-state.ts` exports composable primitives — not a
single `useQueryState` hook — that pages combine to build the `QueryParams`
object every list service accepts. Each primitive is a thin, well-defined
contract:

| Hook | Returns | Contract |
|---|---|---|
| `useSearch(initial?, delay?)` | `{ term, debouncedTerm, setTerm, clear }` | `debouncedTerm` is the value pages must pass into `QueryParams.search`; `term` is only for the input's live value. Default debounce: 250ms. |
| `useFilters(initial)` | `{ filters, setFilter, setFilters, reset, activeCount }` | `"all"` is the canonical sentinel for "no filter" on a given key — `activeCount` explicitly excludes `undefined`, `""`, `"all"`, and empty arrays. |
| `usePagination(pageSize?)` | `{ page, pageSize, setPage, setPageSize, reset, pageCount }` | `setPageSize` always resets `page` to 1; `pageCount(total)` is a pure function of the current `pageSize`. Defaults come from `PAGINATION` (`defaultPage: 1`, `defaultPageSize: 10`). |
| `useSorting(defaultField, defaultDirection?)` | `{ sortBy, sortDir, toggle }` | `toggle(field)` flips direction if `field === sortBy`, otherwise switches field and resets to `"asc"`. |
| `useSelection(initial?)` | `{ selected, toggle, toggleAll, clear, isSelected, count }` | Generic over the id type; `toggleAll(ids)` is a full-clear when the current selection already equals `ids`. |
| `useQueryParams({ initialFilters, defaultSortBy, defaultSortDir?, pageSize? })` | Composed `QueryParams` builder | Combines all of the above into the single object every `*Service.list(params)` contract accepts. |

**Important naming note:** despite the file name, these hooks currently
manage state in local component `useState`, not in the router's URL search
params. `useEntityTable` (§12.5) exhibits the same characteristic — its
`search`, `filters`, `page`, `sortBy` are local state, not synced to the
URL. This is the documented current behavior, not the target: bookmarkable,
shareable filter/sort/page/tab state is a product requirement (evidenced by
`ActionTarget.search` in `src/services/home/types.ts`, which already models
navigation *into* a page with a `Record<string, string>` of search params,
e.g. `to("/remediation/findings", { severity: "critical", status: "open" })`).

**Search-param contract convention going forward:** every page that accepts
inbound `search` params (already true for navigation targets produced by
`actionDispatcherService.dispatch`, §12.7) must document its contract as a
flat `Record<string, string>` matching the filter/sort vocabulary already
used by `QueryParams` (`status`, `severity`, `sort`, `filter`, `tab`,
`wizard`, `scanId`, `runId`, etc.), and `useFilters`/`usePagination`/
`useSorting` must be wired to read their initial value from and write their
changes back to the router's search params (via TanStack Router's
`useSearch`/`navigate({ search })`) rather than local `useState`, so a
refreshed or shared URL reproduces the exact table view. Until that wiring
lands, no filter/sort/page state in this app is shareable by URL — treat
that as a known limitation, not a hidden feature.

## 12.5 `useEntityTable` — the table state engine

`src/shared/hooks/use-entity-table.ts` is the single implementation every
list/table page composes against (`FindingExplorerService.list`,
`InvestigationService.list`, `testCaseService.list`, etc. — any
`(params: QueryParams) => Promise<Paginated<T>>` fetcher). It owns:

- **Pagination**: `page`, `pageSize` (default 25), `pageCount`; changing
  `debouncedSearch`, `filters`, `pageSize`, `sortBy`, or `sortDir` resets
  `page` to 1 via an internal `useEffect`.
- **Sorting**: `sortBy`/`sortDir` with `toggleSort(field)` (same flip/reset
  semantics as `useSorting` in §12.4).
- **Filtering**: `filters` (`Record<string, FilterValue>`), `setFilter`,
  `resetFilters` (also clears `search`), and `activeFilterCount`.
- **Selection**: `selected` (string ids from `identify(row)`), `toggleRow`,
  `togglePageSelection` (select/clear the current page), `clearSelection`.
- **Column state**: `hiddenColumns` and `columnWidths`, both persisted to
  `localStorage` per table `key` via `useLocalStorage` (`table.${key}.hidden`,
  `table.${key}.widths`) — never lost on reload, never synced across
  devices/tenants (client-only convenience).
- **Saved views**: `savedFilters` (`SavedTableFilter[]`, persisted at
  `table.${key}.filters`), `saveCurrentFilter(name)`, `applySavedFilter`,
  `removeSavedFilter`. These are a *client-local* bookmark of a filter/sort
  combination — distinct from server-backed saved views such as
  `FindingExplorerService.savedViews()`/`saveView()` in
  `src/services/remediation/types.ts` or `InvestigationService.savedViews()`
  in `src/services/ai-security/types.ts`, which are shareable
  (`SavedFindingView.shared`, `SavedView.shared`) and persist server-side.
  Pages that expose both must not conflate them in the UI.
- **Auto-refresh**: `autoRefresh` (defaults to `refreshInterval > 0`) driving
  `useQuery`'s `refetchInterval`, mirroring the `queueQuery` pattern in
  §12.2.2.
- **Query wiring**: internally calls `useQuery({ queryKey: [key, params], queryFn: () => fetcher(params), placeholderData: keepPreviousData })`
  — `key` here is the table's own namespace string (e.g., `"findings"`),
  and `keepPreviousData` is what prevents the table from flashing to a
  loading skeleton on every page/filter change.

Composition guidance: a page never re-implements pagination/sorting/
selection logic; it configures one `useEntityTable({ key, fetcher, identify,
columns, defaultSort, defaultFilters })` call and renders off its returned
object. `key` must be globally unique per distinct table (it is both the
query-cache namespace and the `localStorage` prefix) — colliding keys across
two different tables would cross-contaminate column/filter persistence and
the query cache.

## 12.6 `localStorage` persistence via `STORAGE_KEYS`

`src/shared/constants/index.ts` centralizes the plain (non-Zustand)
`localStorage` key namespace:

```ts
export const STORAGE_KEYS = {
  theme: "asap.theme",
  sidebar: "asap.sidebar",
  recentItems: "asap.recent-items",
  tablePrefs: "asap.table-prefs",
  filters: "asap.filters",
} as const;
```

- All keys are namespaced under the `asap.` prefix, matching the Zustand
  store's `asap.ui` persistence key (§12.3) — one prefix, one product,
  simplifying "clear local platform state" support tooling.
- `useLocalStorage<T>(key, initialValue)` (`src/shared/hooks/use-local-storage.ts`)
  is the sole read/write primitive: it is SSR-safe (defers `localStorage`
  reads to a post-mount `useEffect`, exposing a `hydrated` flag so
  components can avoid a hydration flash), fails soft on quota errors or
  malformed JSON (`try/catch`, silently ignored), and exposes `remove()` to
  reset to `initialValue`.
- `useEntityTable` (§12.5) uses dynamic, per-table keys
  (`table.${key}.hidden`, `.widths`, `.filters`) rather than the static
  `STORAGE_KEYS.tablePrefs`/`STORAGE_KEYS.filters` constants — those two
  constants are reserved for a future *cross-table* default (e.g., a global
  "always show all columns" preference), not for per-table state, which
  must remain independently keyed to avoid collisions between tables.
- Rule: any new persisted client preference must add a named entry to
  `STORAGE_KEYS` (or a documented dynamic key pattern, as `useEntityTable`
  does) rather than an inline string literal, so the full persisted-state
  surface remains auditable from one file.

## 12.7 The jobs engine and notification stream as pseudo-realtime channels

Two in-memory services simulate the asynchronous/push surfaces a real
backend will serve over SSE/SignalR:

- **`jobService`** (`src/services/core/jobs.ts`): a `Map<ID, Job>` with a
  `setTimeout`-driven phase progression through `JOB_PHASE_SEQUENCE`
  (`queued → initializing → running → processing → ai-analysis → completed
  → report-ready`, or `failed`/`cancelled`), exposing `subscribe(listener)`
  (all jobs) and `subscribeToJob(id, listener)` (one job). `useJobs()` and
  `useJob(id)` (`src/shared/hooks/use-jobs.ts`) are the only consumers
  components should use — they wrap `subscribe`/`subscribeToJob` in
  `useEffect` and expose plain React state.
- **`notificationService`** (`src/services/core/notifications.ts`): an
  in-memory `Notification[]` list satisfying the shared `NotificationService`
  contract (`list`, `unreadCount`, `markRead`, `markAllRead`, `dismiss`,
  `subscribe`, `preferences`, `updatePreferences`), plus `pushNotification`
  as the sole write path and `connectJobNotifications()` as a bridge that
  turns `JobPhase.Queued` / `JobPhase.ReportReady` / `JobPhase.Failed`
  transitions into notifications exactly once per `${job.id}:${job.phase}`
  pair (idempotency guard via an `announced` `Set`). `useNotifications()`
  (`src/shared/hooks/use-notifications.ts`) is the consumer-facing hook.

**Mapping to a future SignalR/SSE channel:**

| Current (in-memory simulation) | Target (real backend) |
|---|---|
| `jobService.subscribe(listener)` / `subscribeToJob(id, listener)` fan-out via a `Set<listener>` in module scope | A SignalR hub group per tenant/workspace (or an SSE stream per job id) pushing `JobProgressUpdated` frames shaped like `Job` |
| `setTimeout`-driven `advance()` phase simulation | Real worker/orchestrator emitting `mission.*`/`scan.*` domain events (`docs/10-event-catalog.md` §10.3), projected into job-progress frames |
| `notificationService.subscribe(handler)` in-memory fan-out | A SignalR hub (`/hubs/notifications`) or SSE endpoint the client connects to once per session, replacing the in-memory `Set<listener>` with a WebSocket subscription scoped by `tenantId`/`workspaceId` |
| `connectJobNotifications()` bridge (client-side job→notification translation) | Server-side: the Notification service (§10.2/§10.8 in the event catalog) already subscribes to `mission.*`, `scan.*`, `fix.*`, etc. and emits `notification.sent.v1`; the client bridge becomes unnecessary once notifications originate server-side |
| `useJobs()`/`useJob(id)`/`useNotifications()` hooks | Same hooks, same return shape — only the underlying `subscribe` implementation changes from an in-memory `Set` to a hub connection, so **no component using these hooks needs to change** |

This is the concrete reason the hook-boundary (`useJobs`, `useJob`,
`useNotifications`) exists rather than components calling `jobService`/
`notificationService` directly: it is the seam where the transport swaps
from simulated to real without touching a single page component.

## 12.8 Page-state conventions

`src/shared/components/page-state.tsx` (`PageState`) and
`src/shared/components/states.tsx` (`EmptyState`, `ErrorState`,
`LoadingState`, `SkeletonLoader`) define one canonical state machine every
data-bound page/section must render through, evaluated in this fixed order:

1. **Offline** — `useOnlineStatus()` (listens to `window` `online`/`offline`)
   short-circuits to an offline `EmptyState` before anything else renders,
   regardless of permission or query state.
2. **Permission** — if a `permission: Permission` prop is supplied and
   `usePlatformOptional()` resolves a platform context where
   `platform.can(permission)` is `false`, renders a locked `EmptyState`
   naming the required permission and the user's current role. This is the
   same advisory-only frontend gate documented in §11.9–§11.10 of
   `docs/11-permission-model.md` — it is a UX affordance, not the
   authorization boundary.
3. **Loading** — `isLoading` (pass a query's `isPending`, not `isFetching`,
   so background refetches don't blank the page) renders `skeleton`:
   `"rows"` (default, `SkeletonLoader`), `"spinner"` (`LoadingState`), or a
   caller-supplied `ReactNode`.
4. **Error** — `isError` renders `ErrorState` with the error message (if an
   `Error` instance) and an optional `onRetry` (typically `query.refetch`).
5. **Empty** — `isEmpty` renders `EmptyState` with caller-supplied
   `emptyTitle`/`emptyDescription`/`emptyAction`.
6. **Content** — otherwise renders `children`.

Rule: every list/detail page composes `PageState` (or the underlying
`EmptyState`/`ErrorState`/`LoadingState` primitives directly for
non-page-level sections) rather than hand-rolling conditional rendering, so
offline/permission/loading/error/empty states are visually and behaviorally
identical platform-wide.

## 12.9 What must never live in client state

The boundary between "cache the response" and "trust the client" is
absolute. The following categories must never be held as authoritative
client state — meaning: the client may render a cached copy for UX
responsiveness, but must never be the system of record, and no client-held
value may be trusted by the server without independent re-verification:

- **Authorization decisions.** `PlatformContextValue.permissions`,
  `ActionButton`'s `permission` prop, and `PageState`'s `permission` prop are
  UI conveniences only (`docs/11-permission-model.md` §11.10). No client
  state (TanStack Query cache, Zustand store, URL param, or `localStorage`)
  may be treated as the authoritative answer to "is this action allowed" —
  every command/query must be re-authorized server-side against the
  caller's verified role and tenant claim.
- **Derived security verdicts.** AI-generated confidence scores
  (`ConfidenceScore`, `AiThresholds.autoApproveConfidence`), risk levels
  (`RiskLevel`, `RiskAnalysis.level`), regression risk
  (`RegressionAnalysis`), and verification outcomes
  (`VerificationOutcome`) are cached for display, but the *decision* to
  auto-apply a fix, gate a release, or close a finding must always be
  recomputed and enforced server-side at the moment of the mutating action
  — a stale or client-tampered cached verdict must never be the basis for
  an approval, an auto-apply, or a release-gate pass (see §13.7/§13.11 of
  `docs/13-ai-orchestration.md` for the corresponding AI-layer guardrails).
- **Secrets and credentials.** Nothing in `AiProviderConfig`,
  `RemediationSettings.aiPolicies`, integration connector settings, or any
  future auth token may be persisted in `localStorage`, `sessionStorage`,
  the Zustand `persist` envelope, the TanStack Query cache, or a URL search
  param. `STORAGE_KEYS` and `useUiStore`'s `partialize` intentionally
  enumerate only UI-preference fields (`theme`, `sidebarCollapsed`,
  `recentItems`, table prefs) — no key for a token, API key, or session
  secret should ever be added to that list; secrets belong in memory only,
  scoped to the shortest-lived context that needs them (ideally never
  touching the frontend at all, via an httpOnly session cookie).
- **Tenant/role identity as a caller-supplied value.** As documented in
  `docs/11-permission-model.md` §11.4, `tenantId`/`workspaceId`/`role` must
  never be read from client state and forwarded as a trusted request
  parameter; they must be derived server-side from a verified identity
  token on every request.

Violating any of these turns a UI convenience into a security hole: a
disabled button, a cached "approved" verdict, or a locally stored role is
never proof of authorization — only the backend's independent check is.
