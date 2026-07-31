# Backend Readiness Report — Platform Readiness & Engineering Contracts v1.0

Status: **APPROVED — ready for ASP.NET Core implementation**
Frontend state: Frontend Production Freeze v1.0 (no redesign required)

## 1. Scope delivered

| Phase | Deliverable | Location | Status |
|---|---|---|---|
| 1 | Shared contracts package (framework-free TypeScript) | `packages/contracts/` | Complete — 18 bounded contexts, 150 files |
| 2 | Domain model, aggregates, invariants, lifecycles | `docs/04-domain-model.md` | Complete |
| 3 | Service contract inventory | `docs/08-service-contracts.md` | Complete |
| 4 | Event catalogue | `docs/10-event-catalog.md` | Complete |
| 5 | Permission / RBAC model | `docs/11-permission-model.md` | Complete |
| 6 | REST API readiness spec (OpenAPI 3.1 conventions) | `docs/09-api-contracts.md` | Complete |
| 7 | Engineering documentation suite | `docs/00`–`docs/19` | Complete — 20 documents, ~6.2k lines |
| 8 | This readiness report | `docs/20-backend-readiness-report.md` | Complete |

## 2. Contracts package

`packages/contracts/` is the shared kernel between the frozen frontend and the
future backend. It contains no React, no `@/` imports, and no runtime logic —
only types, interfaces and const-object enums.

Bounded contexts: `common` (shared kernel), `auth`, `workspace`, `project`,
`mission`, `scan`, `finding`, `remediation`, `automation`, `security`,
`quality`, `ai`, `seo`, `release`, `reports`, `notifications`, `search`,
`team`, `settings`.

Each module follows the same file contract:

```text
<module>/
  enums.ts      const-object enums, wire-serialisable as string enums
  models.ts     domain models / aggregates
  dtos.ts       request and response transfer objects
  commands.ts   write intents (Command<"module.entity.action", Payload>)
  queries.ts    read intents (Query<"module.entity.list", Params>)
  events.ts     DomainEvent specialisations + <Module>Event union
  services.ts   Promise-returning service interfaces
  index.ts      barrel
```

Every service method carries a TSDoc comment declaring the required
`Permission` and the expected REST endpoint, so the API surface is derivable
mechanically from the type system.

## 3. Verification

| Check | Command | Result |
|---|---|---|
| Contracts typecheck | `bunx tsgo --noEmit -p packages/contracts/tsconfig.json` | Clean |
| Application typecheck | `bunx tsgo --noEmit` | Clean |
| Framework leakage | `rg "from ['\"]react\|from ['\"]@/" packages/` | Zero matches |
| Frontend mutations | `src/**` diff | None — freeze respected |

## 4. Integration path

1. Generate C# DTOs/enums from `packages/contracts` (or hand-port; the shapes
   are 1:1 with `System.Text.Json` defaults using camelCase).
2. Implement endpoints per `docs/09-api-contracts.md`; honour `Paginated<T>`,
   `QueryParams` and the RFC 7807 `ProblemDetails` error contract verbatim.
3. Enforce the permission matrix in `docs/11-permission-model.md` server-side;
   the frontend's `ActionButton`/`PageState` gating is UX only, never a control.
4. Publish the event catalogue (`docs/10-event-catalog.md`) on the bus and
   surface it to the client via SignalR/SSE as described in
   `docs/12-state-management.md`.
5. Swap the in-memory adapters for HTTP adapters at the single seam
   `src/services/http.ts` + `src/shared/services/registry.ts`. No UI, route,
   query key, or component changes are required.

## 5. Remaining gaps

| Gap | Severity | Note |
|---|---|---|
| `PlatformProvider` hardcodes `role = UserRole.Admin` | Medium | Resolves when the real session endpoint lands; contract already defined in `packages/contracts/auth`. |
| `useQueryState` / `useEntityTable` use local state rather than URL sync | Low | Documented in `docs/12-state-management.md`; cosmetic, no contract impact. |
| No route-level `<RequirePermission>` guard | Low | Protection is opt-in per action/page by design; server remains authoritative. |
| Contracts are types only — no runtime validators | Low | Zod/FluentValidation schemas to be generated during backend Sprint 1 (`docs/14-backend-roadmap.md`). |

None of these require frontend redesign or contract changes.

## 6. Decision

The frontend is a complete, executable engineering specification. A backend
team can implement the platform from `packages/contracts` and `docs/` without
consulting the UI. **Backend Readiness: approved.**
