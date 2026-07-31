## Hardening Phase — Plan

No new modules, no redesign, no removed functionality. Work runs in 5 sequential passes so each is verifiable.

### Pass 1 — Mock repository + service hardening
- Add `src/services/core/repository.ts`: generic typed repository with CRUD, filter, sort, search, pagination, latency simulation, seeded random failures, retry/backoff.
- Route every existing dataset (projects, automation, security, ai-security, release) through it; pages/components stop importing datasets directly.
- Add long-running job simulation (queued → initializing → running → processing → AI analysis → completed → report ready) exposed as a typed `jobService` with subscription.

### Pass 2 — Shared interaction primitives
- Upgrade `DataGrid` once, in place: sorting, filtering, column visibility + resize, pagination, quick + advanced search, saved filters, bulk select/actions, CSV export, XLSX export hook point, keyboard nav, skeleton, empty state, responsive.
- Add `useEntityTable` hook so every table page gets that behaviour by config, not by copy-paste.
- Add `FormShell` (React Hook Form + Zod + dirty detection + unsaved-changes blocker + reset/cancel/submit/loading/error/success) and `ActionButton` (loading, disabled, permission-aware, confirm, toast feedback).
- Add `PageState` wrapper covering loading / error / empty / permission / offline / success.

### Pass 3 — Module rollout
Apply the primitives module by module: Dashboard → Projects → Automation → Security → AI Analysis → Release → Reports/Team/Settings. Each page loses local arrays and dummy state, gains service-driven data, animated counters, refresh + auto-refresh hook point, and real workflow transitions.

### Pass 4 — Platform behaviour
- Global Notification Center backed by `notificationService` (success/warning/error/info/progress/background jobs).
- Command palette extended with every important action, plus a keyboard-shortcut registry.
- Centralised state audit: remove duplicated local state, keep UI state in the existing Zustand store.

### Pass 5 — Quality gate
- Accessibility sweep (ARIA labels, focus/selection states, keyboard paths), responsive sweep at mobile→ultrawide, virtualization on long lists, memoization and route-level splitting.
- Duplicate component/hook/type elimination, strict TypeScript, `tsgo` zero errors, Playwright pass over every route with console-error assertion.

### Technical notes
- Repository stays behind the existing `src/shared/services` registry so an ASP.NET Core HTTP adapter can replace it with no UI change.
- `xlsx` export is contract-only (returns a job) until a backend exists; CSV is fully client-side.
- Existing design tokens, layouts, sidebar, topbar and palette are reused untouched.

I'll start with Pass 1 and report after each pass.
