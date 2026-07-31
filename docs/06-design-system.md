# 06 — Design System (Frozen)

Status: frozen. The tokens, primitives and shared component library documented
here are implemented in `src/styles.css`, `src/shared/tokens/index.ts`,
`src/shared/utils/mappings.ts`, `src/shared/components/*` and
`src/shared/layouts/index.tsx`. Nothing in `src/` may be modified as part of
documentation work; this file is a description of what already exists.

## 1. Token architecture

All color is expressed in `oklch()` and defined as CSS custom properties in
`src/styles.css`, then re-exposed to Tailwind v4 through an `@theme inline`
block (`--color-*` variables that alias the raw `--*` custom properties). Light
values live under `:root`; dark values are overridden under `.dark`. The app
renders with `<html class="dark">` by default (`src/routes/__root.tsx`,
`RootShell`), so the dark palette is the primary experience.

Non-color primitives (spacing, radius, elevation, motion, typography scale,
component sizing, breakpoints, z-index) are mirrored in TypeScript by
`src/shared/tokens/index.ts` as `spacing`, `radius`, `elevation`/`shadows`,
`animation`, `transitions`, `typography`, `componentSizes`, `breakpoints`,
`zIndex`, and the aggregate `designTokens` object. The module's own comment is
explicit about intent: "These DO NOT change the visual design; they centralize
the values so every module composes the same spacing, radii, motion and sizing
scales."

### Hard rule: no hardcoded color utilities

`src/shared/utils/mappings.ts` states the rule directly: "All colors resolve
to semantic design tokens — never raw hex values." In practice this means:

- No component may use raw Tailwind palette classes (`bg-red-500`,
  `text-blue-600`, `#ffffff`, `rgb(...)`) for anything user-visible.
- Every color usage must resolve through a `--color-*` semantic token (e.g.
  `bg-primary`, `text-critical`, `border-border`) or through the `TokenTone`
  → `toneStyles` indirection in `src/shared/utils/mappings.ts`.
- Severity/status/priority/risk colors are never chosen ad hoc by feature
  code; they are looked up from the tone maps (`severityTone`, `priorityTone`,
  `riskTone`, `executionStatusTone`, `executionResultTone`, `issueStatusTone`,
  `approvalStatusTone`, `notificationTone`) and rendered through
  `src/shared/components/badges.tsx`.
- New semantic needs are satisfied by adding a CSS variable pair
  (`--foo` / `--foo-foreground`) plus a `--color-foo` alias in the `@theme
  inline` block — never by inlining a color value in a component.

## 2. Semantic token catalogue

Values below are taken verbatim from `src/styles.css`. All tokens are declared
in the `oklch(lightness chroma hue [/ alpha])` format.

### 2.1 Base surface & text

| Token | Light (`:root`) | Dark (`.dark`) | Intended use |
| --- | --- | --- | --- |
| `--background` | `oklch(0.985 0.003 240)` | `oklch(0.17 0.014 260)` | App canvas background (`bg-background`) |
| `--foreground` | `oklch(0.21 0.02 258)` | `oklch(0.94 0.006 250)` | Default body text (`text-foreground`) |
| `--surface` | `oklch(0.965 0.004 250)` | `oklch(0.205 0.015 260)` | Recessed section backgrounds distinct from cards |
| `--surface-foreground` | `oklch(0.21 0.02 258)` | `oklch(0.94 0.006 250)` | Text on `--surface` |
| `--card` | `oklch(1 0 0)` | `oklch(0.215 0.015 260)` | Card/panel background (`bg-card`, `.panel` utility) |
| `--card-foreground` | `oklch(0.21 0.02 258)` | `oklch(0.94 0.006 250)` | Text on cards |
| `--popover` | `oklch(1 0 0)` | `oklch(0.225 0.016 260)` | Popover/menu/tooltip surfaces |
| `--popover-foreground` | `oklch(0.21 0.02 258)` | `oklch(0.94 0.006 250)` | Text on popovers |

### 2.2 Interactive / brand

| Token | Light | Dark | Intended use |
| --- | --- | --- | --- |
| `--primary` | `oklch(0.55 0.15 232)` | `oklch(0.72 0.13 225)` | Primary actions, active nav, brand accents |
| `--primary-foreground` | `oklch(0.99 0.005 240)` | `oklch(0.17 0.014 260)` | Text/icons on primary surfaces |
| `--secondary` | `oklch(0.945 0.006 250)` | `oklch(0.26 0.017 260)` | Secondary buttons, subdued chips |
| `--secondary-foreground` | `oklch(0.3 0.02 258)` | `oklch(0.92 0.006 250)` | Text on secondary surfaces |
| `--muted` | `oklch(0.955 0.005 250)` | `oklch(0.26 0.017 260)` | Muted backgrounds (disabled fields, skeletons, empty-state icon well) |
| `--muted-foreground` | `oklch(0.53 0.018 256)` | `oklch(0.68 0.015 256)` | Secondary/caption text |
| `--accent` | `oklch(0.93 0.03 220)` | `oklch(0.3 0.035 235)` | Hover/highlight backgrounds |
| `--accent-foreground` | `oklch(0.28 0.05 240)` | `oklch(0.93 0.01 240)` | Text on accent backgrounds |
| `--destructive` | `oklch(0.55 0.21 25)` | `oklch(0.63 0.2 24)` | Destructive actions (delete, revoke) |
| `--destructive-foreground` | `oklch(0.99 0.005 240)` | `oklch(0.15 0.01 260)` | Text on destructive surfaces |
| `--border` | `oklch(0.9 0.008 252)` | `oklch(0.3 0.016 260)` | All hairline borders/dividers |
| `--input` | `oklch(0.9 0.008 252)` | `oklch(0.32 0.017 260)` | Form control borders |
| `--ring` | `oklch(0.6 0.13 232)` | `oklch(0.65 0.13 228)` | Focus rings |

### 2.3 Severity / risk / status semantics

| Token | Light | Dark | Intended use |
| --- | --- | --- | --- |
| `--critical` / `--critical-foreground` | `oklch(0.53 0.22 20)` / `oklch(0.99 0.005 240)` | `oklch(0.63 0.2 22)` / `oklch(0.16 0.01 260)` | Critical severity/risk (findings, gates, vulnerabilities) |
| `--high` / `--high-foreground` | `oklch(0.65 0.18 45)` / `oklch(0.2 0.03 45)` | `oklch(0.72 0.16 48)` / `oklch(0.16 0.01 260)` | High severity/risk |
| `--medium` / `--medium-foreground` | `oklch(0.78 0.15 85)` / `oklch(0.25 0.04 85)` | `oklch(0.8 0.14 88)` / `oklch(0.18 0.02 88)` | Medium severity/priority/status |
| `--low` / `--low-foreground` | `oklch(0.68 0.09 220)` / `oklch(0.2 0.03 220)` | `oklch(0.7 0.08 222)` / `oklch(0.16 0.01 260)` | Low severity/risk |
| `--success` / `--success-foreground` | `oklch(0.62 0.14 158)` / `oklch(0.99 0.005 240)` | `oklch(0.7 0.14 160)` / `oklch(0.16 0.01 260)` | Passed/completed/approved states |
| `--info` / `--info-foreground` | `oklch(0.6 0.13 250)` / `oklch(0.99 0.005 240)` | `oklch(0.68 0.12 250)` / `oklch(0.16 0.01 260)` | Informational/running/in-progress states |

These six pairs back the `TokenTone` union (`critical | high | medium | low |
success | info | muted | primary`) in `src/shared/utils/mappings.ts`, plus
`muted` and `primary` from section 2.2, giving the eight tones every badge,
dot and progress element draws from.

### 2.4 Charts

| Token | Light | Dark | Intended use |
| --- | --- | --- | --- |
| `--chart-1` | `oklch(0.58 0.15 232)` | `oklch(0.7 0.13 228)` | Series 1 (primary metric line/bar) |
| `--chart-2` | `oklch(0.65 0.14 175)` | `oklch(0.72 0.13 172)` | Series 2 |
| `--chart-3` | `oklch(0.66 0.17 45)` | `oklch(0.74 0.15 55)` | Series 3 |
| `--chart-4` | `oklch(0.55 0.2 20)` | `oklch(0.64 0.19 22)` | Series 4 |
| `--chart-5` | `oklch(0.6 0.14 290)` | `oklch(0.68 0.14 292)` | Series 5 |

### 2.5 Sidebar

| Token | Light | Dark | Intended use |
| --- | --- | --- | --- |
| `--sidebar` | `oklch(0.975 0.004 250)` | `oklch(0.19 0.015 260)` | Sidebar background |
| `--sidebar-foreground` | `oklch(0.32 0.018 258)` | `oklch(0.82 0.01 250)` | Sidebar text |
| `--sidebar-primary` / `-foreground` | `oklch(0.55 0.15 232)` / `oklch(0.99 0.005 240)` | `oklch(0.72 0.13 225)` / `oklch(0.17 0.014 260)` | Active nav item |
| `--sidebar-accent` / `-foreground` | `oklch(0.93 0.01 250)` / `oklch(0.24 0.02 258)` | `oklch(0.26 0.02 258)` / `oklch(0.95 0.006 250)` | Hovered nav item |
| `--sidebar-border` | `oklch(0.9 0.008 252)` | `oklch(0.28 0.016 260)` | Sidebar divider |
| `--sidebar-ring` | `oklch(0.6 0.13 232)` | `oklch(0.65 0.13 228)` | Sidebar focus ring |

### 2.6 Elevation & brand gradient (non-oklch-only composites)

| Token | Light | Dark | Intended use |
| --- | --- | --- | --- |
| `--shadow-panel` | `0 1px 2px 0 oklch(0.2 0.02 258 / 0.06), 0 8px 24px -12px oklch(0.2 0.02 258 / 0.18)` | `0 1px 2px 0 oklch(0 0 0 / 0.4), 0 12px 32px -16px oklch(0 0 0 / 0.7)` | Panel elevation (`.panel` utility, `elevation.panel` token) |
| `--gradient-brand` | `linear-gradient(135deg, oklch(0.6 0.15 232), oklch(0.62 0.13 190))` | `linear-gradient(135deg, oklch(0.72 0.13 225), oklch(0.74 0.12 185))` | Brand gradient text/backgrounds (`.brand-gradient-text` utility) |

### 2.7 Radius

`--radius: 0.5rem` is the single root value; `--radius-sm/md/lg/xl/2xl` are
derived offsets (`calc(var(--radius) - 3px)` through `calc(var(--radius) +
8px)`) declared in the `@theme inline` block and exposed as `radius.sm …
radius.2xl` in `src/shared/tokens/index.ts`, plus `radius.full` (`9999px`) for
pills/avatars.

## 3. Typography

Fonts are loaded in `src/routes/__root.tsx` via a Google Fonts `<link>`
(`Manrope:wght@400;500;600;700;800` and `JetBrains+Mono:wght@400;500;600`) and
bound to Tailwind through `--font-sans` / `--font-mono` in the `@theme inline`
block of `src/styles.css`:

- `--font-sans: "Manrope", ui-sans-serif, system-ui, sans-serif` — all UI text.
- `--font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace` —
  code, diffs, terminal/log viewers, identifiers, badge labels.

`body` sets `font-family: var(--font-sans)` plus `font-feature-settings: "cv02",
"cv03", "ss01"` (Manrope stylistic sets) and antialiasing in `@layer base`.

The type scale is not a numeric ramp; it is a named set of Tailwind class
fragments in `src/shared/tokens/index.ts` (`typography`), so every screen uses
the same combination of size/weight/color instead of ad hoc classes:

| Token | Classes | Use |
| --- | --- | --- |
| `pageTitle` | `text-xl font-semibold tracking-tight` | Route-level `<h1>` (via `PageHeader`) |
| `sectionTitle` | `text-sm font-semibold text-foreground` | Panel/section headings |
| `cardTitle` | `text-sm font-medium` | Card headers |
| `body` | `text-sm` | Default body copy |
| `caption` | `text-xs text-muted-foreground` | Helper/secondary text |
| `metric` | `text-2xl font-semibold tabular-nums` | KPI numbers (`MetricCard`) |
| `mono` | `font-mono text-xs` | Inline code, IDs, hashes |
| `overline` | `text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground` | Eyebrow/section labels |

Badges (`badgeBase` in `src/shared/components/badges.tsx`) use a dedicated
mono treatment: `font-mono text-[10px] font-semibold uppercase
tracking-wider`.

## 4. Spacing & density

`spacing` in `src/shared/tokens/index.ts` defines the scale used across
layouts: `none (0)`, `xs (0.25rem)`, `sm (0.5rem)`, `md (0.75rem)`, `lg
(1rem)`, `xl (1.25rem)`, `2xl (1.5rem)`, `3xl (2rem)`, `4xl (2.5rem)`, plus two
semantic aliases: `section (1.25rem)` for spacing between page sections and
`page (1.5rem)` for the outer page gutter. Layout primitives
(`src/shared/layouts/index.tsx`) standardize on `space-y-5` (1.25rem) between
header/toolbar/content blocks.

Density (row height, control height, icon size) is centralized in
`componentSizes`:

| Group | Values | Use |
| --- | --- | --- |
| `control` | `sm: h-8`, `md: h-9`, `lg: h-10` | Buttons/inputs |
| `icon` | `xs: size-3.5`, `sm: size-4`, `md: size-5`, `lg: size-6` | Icon sizing |
| `row` | `compact: h-9`, `comfortable: h-12` | Data grid row density |
| `sidebarWidth` / `sidebarCollapsedWidth` | `248` / `56` (px) | App shell sidebar |
| `topbarHeight` | `56` (px) | App shell top bar |
| `inspectorWidth` | `380` (px) | `InspectorLayout` default rail width |

`breakpoints` (`sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`) and
`zIndex` (`base 0`, `sticky 20`, `drawer 40`, `overlay 50`, `toast 60`)
round out the layout primitives that every shared layout and overlay
component consumes instead of inlining raw numbers.

## 5. Elevation

`elevation` (aliased as `shadows`) exposes two levels beyond `none`:

- `panel` → `var(--shadow-panel)` — the standard card/panel elevation, applied
  through the `.panel` utility class (`background-color: var(--color-card);
  border: 1px solid var(--color-border); border-radius: var(--radius-lg);
  box-shadow: var(--shadow-panel);`) defined via `@utility panel` in
  `src/styles.css`.
- `overlay` → `0 24px 48px -24px oklch(0 0 0 / 0.45)` — deeper elevation for
  drawers, dialogs and popovers that float above panel content.

## 6. Motion

`animation` and `transitions` in `src/shared/tokens/index.ts` define the only
sanctioned durations and easings:

| Duration token | ms | Easing token | Curve |
| --- | --- | --- | --- |
| `instant` | 80 | `standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `fast` | 140 | `accelerate` | `cubic-bezier(0.4, 0, 1, 1)` |
| `normal` | 220 | `decelerate` | `cubic-bezier(0, 0, 0.2, 1)` |
| `slow` | 320 | — | — |

`transitions.base`, `transitions.color` and `transitions.transform` compose
these into ready-to-use CSS `transition` values. `src/styles.css` additionally
defines a bespoke keyframe animation, `home-aurora-drift` (18s, ease-in-out,
alternate), used by the `@utility home-aurora` decorative background on the
home route only.

## 7. Shared component library (`src/shared/components`)

The barrel `src/shared/components/index.ts` states the contract explicitly:
"Modules import from `@/shared/components` — never from a sibling feature."
It re-exports the modules below plus the canonical `DataGrid` (aliased
`EnterpriseDataGrid`), structured viewers (`TerminalViewer`/`LogViewer`,
`JsonViewer`/`JSONViewer`, `TreeView`, `CodeEditor`/`CodeViewer`,
`DiffViewer`), `VariableEditor`, primitive re-exports (`Tabs*`, `Accordion*`,
`PageHeader`) so every module has one import surface for these primitives.

### 7.1 `badges.tsx` — severity/status color mapping

| Export | Props summary | When to use |
| --- | --- | --- |
| `ToneBadge` | `{ tone: TokenTone; children; className?; icon? }` | Base badge primitive; underlies every other badge |
| `SeverityBadge` | `{ severity: Severity; className? }` | Any `Severity` value (findings, vulnerabilities, gates) |
| `PriorityBadge` | `{ priority: Priority; className? }` | Backlog/roadmap priority |
| `RiskBadge` | `{ risk: RiskLevel; className? }` | Risk heatmaps, release risk |
| `StatusBadge` | `{ kind: "execution" \| "result" \| "issue" \| "approval"; status; className? }` | Any lifecycle status, resolved through the matching tone map |
| `StatusDot` | `{ tone: TokenTone; label?; pulse?; className? }` | Compact inline status indicator (live/queue rows) |

### 7.2 `cards.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `MetricCard` | KPI value, label, delta/trend | Dashboard/overview KPI strips |
| `MetricCardSkeleton` | none | Loading placeholder for `MetricCard` |
| `StatisticCard` | label/value/icon variant | Secondary stat tiles |
| `ActivityCard` | activity feed entry | Recent activity lists |

### 7.3 `panels.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `SplitView` | two-pane content | Simple side-by-side content (lighter than `SplitLayout`) |
| `MasterDetail` | list + detail pane | List-to-detail browsing without a dedicated route |
| `Drawer` | slide-over panel | Contextual edit/create without navigation |
| `InspectorPanel` | docked inspector content shell | Paired with `InspectorLayout` |
| `PropertyPanel` (+ `PropertyRow`) | key/value row list | Read-only entity metadata display |

### 7.4 `toolbar.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `SearchBar` | controlled search input | List/table search |
| `Toolbar` | flex container for filter/action rows | Top of `ManagementLayout` content |
| `FilterBar` (+ `FilterBarItem`) | chip-style filter row | Simple single-select filters |
| `AdvancedFilter` | multi-field filter builder | Complex query building (severity/status/date-range) |
| `BulkActionBar` | selection count + bulk actions | Multi-select table toolbars |

### 7.5 `action-button.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `ActionButton` | `ActionButtonProps extends Omit<ComponentProps<typeof Button>, "onClick">`, adds `permission?: Permission`, `confirm?`, `onAction` | Any action that must be permission-gated and/or confirmed before firing; wraps `PageState`'s permission model and `ConfirmationDialog` |

### 7.6 `confirmation-dialog.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `ConfirmationDialog` | title/description/action label, `onConfirm` | Destructive or irreversible actions requiring explicit confirmation |

### 7.7 `form-shell.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `FormShell<T extends FieldValues>` | wraps `react-hook-form`, standard field layout, submit/cancel actions | Any create/edit form to guarantee consistent field spacing, labels and error display |

### 7.8 `collaboration.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `TagSelector` | multi-select tag picker | Attaching `Tag` entities |
| `LabelSelector` | multi-select label picker | Attaching `Label` entities |
| `CommentThread` | threaded comments | Entity discussion panels |
| `AttachmentUploader` | file upload control | Attaching `Attachment` entities |
| `FilePreview` | inline file preview | Attachment/evidence preview |
| `ArtifactViewer` | structured artifact viewer | Automation `Artifact` inspection |
| `InlineField` | label + inline-editable value | Compact editable metadata rows |

### 7.9 `progress.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `Timeline` (+ `TimelineItem`) | vertical event timeline | Audit/activity history |
| `ProgressTimeline` (+ `ProgressStage`) | staged progress indicator | Multi-stage job/pipeline progress |
| `ProgressRing` | circular progress | Compact score/percentage display |
| `ExecutionProgress` | execution-specific progress bar | Automation run progress |

### 7.10 `release.tsx` — release readiness widget set

| Export | Props summary | When to use |
| --- | --- | --- |
| `gateStatusTone`, `stageStatusTone`, `checkStatusTone` | tone lookup maps | Internal tone resolution for release widgets |
| `CheckStatusBadge` | `{ status: CheckStatus; className? }` | Quality-gate/check status |
| `ReadinessGauge` | overall readiness score gauge | Release Readiness Center overview |
| `ReleaseScoreCard` | scorecard tile | Release score summaries |
| `ScoreBreakdown` | weighted score breakdown | `/release/score` |
| `QualityGateCard` | single gate detail | `/release/gates` |
| `PipelineViewer` | pipeline stage visualization | `/release/pipeline` |
| `ApprovalTimeline` | approval chain history | `/release/approvals` |
| `CertificateViewer` | release certificate rendering | `/release/certificate` |
| `DeploymentChecklist` | checklist rendering | `/release/checklist` |
| `RiskHeatmap` (+ `RiskHeatmapCell`) | grid heatmap | `/release/risks` |
| `BlockingIssuesPanel` | blocking issue list | `/release/blocking` |
| `ReleaseSummary` | condensed summary panel | Release overview/report contexts |
| `VersionTimeline` | version history timeline | `/release/compare`, `/release/history` |

### 7.11 `prompt-dialog.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `PromptDialog` | single free-text input dialog | Lightweight "name this" / "enter value" prompts |

### 7.12 `seo.tsx` — SEO Intelligence widget set

| Export | Props summary | When to use |
| --- | --- | --- |
| `scoreTone` | score → `ScoreTone` function | Internal tone resolution |
| `SeoScoreGauge` | radial score gauge | SEO overview scores |
| `OptimizationCard` | recommendation card | `/seo/advisor` |
| `IssueExplorer` | selectable issue list | `/seo` issue browsing |
| `RecommendationPanel` | detail panel for a recommendation | Paired with `IssueExplorer` |
| `SchemaViewer` / `SchemaCoverageGrid` | structured-data viewer/grid | `/seo/schema` |
| `PerformanceTimeline` | time-series line for a Web Vital metric | `/seo/vitals`, `/seo/performance` |
| `WebVitalCard` | single vital metric tile | `/seo/vitals` |
| `AccessibilityMatrix` | pass/fail matrix | `/seo/accessibility`, `/release/accessibility` |
| `ContentScoreCard` | content analysis summary | `/seo/content` |
| `SeoTrendChart` / `IssueDistributionChart` / `CoverageBarChart` | chart primitives | `/seo/trends`, `/seo/audits` |
| `TaskBoard` | kanban-style task board | `/seo/tasks` |

### 7.13 `states.tsx` and `page-state.tsx`

| Export | Props summary | When to use |
| --- | --- | --- |
| `EmptyState` | icon/title/description/action | No-data placeholder |
| `ErrorState` | title/description/`onRetry` | Query failure placeholder |
| `LoadingState` | label | Spinner placeholder |
| `SkeletonLoader` | rows/columns | Table/list skeleton |
| `useOnlineStatus` | hook, returns `boolean` | Detect browser connectivity |
| `PageState` | `{ isLoading?, isError?, error?, isEmpty?, onRetry?, permission?: Permission, skeleton?, emptyTitle?, emptyDescription?, emptyAction?, children }` | The mandatory wrapper for every data-bound page/section; implements the state machine below |

`PageState` enforces a single ordered state machine for every screen:
**offline → permission → loading → error → empty → content**, resolving
permission checks through `usePlatformOptional()` (`platform.can(permission)`)
from `src/shared/contexts`. This is the mechanism referenced by "page states
supported" in `docs/07-routing.md`.

## 8. Shared layouts (`src/shared/layouts/index.tsx`)

| Layout | Shape | When to use |
| --- | --- | --- |
| `ManagementLayout` | header + toolbar + content | List/table management screens (most `*.index.tsx`/`*.tsx` list routes) |
| `WorkspaceLayout` | header + content + optional side rail | Authoring/editing screens (e.g. fix workspace) |
| `ConsoleLayout` | header + status bar + scroll-locked panel | Terminal/console-style screens (automation runs, live logs) |
| `MonitoringLayout` | header + KPI strip + content | Live-metrics dashboards |
| `SplitLayout` | resizable two-pane grid via CSS var `--left` | Browse + preview screens (e.g. source/diff explorers) |
| `DetailLayout` | breadcrumb + header + meta strip + content | Entity detail screens (project detail, finding detail) |
| `WizardLayout` (+ `WizardStep`) | progress bar + step chips + panel + back/next | Multi-step creation flows |
| `ReportLayout` | header + print-friendly article + footer | Report/certificate rendering |
| `InspectorLayout` | content + docked inspector rail (`componentSizes.inspectorWidth`) | Content with a toggleable inspector |
| `FullscreenWorkspace` | fixed full-viewport shell with optional header | Distraction-free builders/live consoles |

All layouts compose `PageHeader` (`@/components/common/page-header`) and the
`.panel` utility rather than redefining header or elevation styling locally.

## 9. Enforcement summary

1. Never import a hex/rgb literal or a raw Tailwind palette utility for
   anything semantically meaningful; use the `--color-*` tokens or
   `TokenTone`/`toneStyles`.
2. Never redeclare an enum (`Severity`, `Priority`, `RiskLevel`, etc.) inside a
   feature module — always import from `src/shared/enums`.
3. Never introduce a bespoke card/table/badge/layout primitive inside a
   feature folder if an equivalent already exists in
   `src/shared/components` or `src/shared/layouts`.
4. Any new data-bound view must be wrapped in `PageState` (or compose it) so
   offline, permission, loading, error and empty states are handled
   uniformly.
