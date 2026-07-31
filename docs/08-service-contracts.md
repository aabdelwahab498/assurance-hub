# 08 — Service Contracts (Phase 3)

Status: frozen source, living documentation. Every frontend feature module
depends on a TypeScript service **interface**, never on a concrete
implementation. Today each interface is satisfied by an in-memory adapter
(`request()` in `src/services/http.ts`, or `createRepository()` in
`src/services/core/repository.ts`); tomorrow the same interface will be
satisfied by an HTTP client against the ASP.NET Core API. No feature
component, hook, or page imports a dataset or a concrete adapter directly —
only the interface (or, for shared cross-cutting concerns, `getService()`
from `src/shared/services/registry.ts`).

This document catalogues every typed service interface under `src/services/**`
and `src/shared/services/contracts.ts`, the shape of its methods, and how it
maps onto the durable, framework-free contracts now published in
`packages/contracts/**`.

## 1. Two contract layers

There are two, deliberately overlapping, sources of truth:

| Layer | Location | Purpose |
| --- | --- | --- |
| Module service interfaces | `src/services/<module>/index.ts` (interface + adapter together) and `src/services/<file>Service.ts` | What the current React/TypeScript frontend calls today. Backed by mock adapters. |
| Shared service contracts | `src/shared/services/contracts.ts` | Cross-cutting concerns (notifications, search, export, upload, comments, integrations…) used by more than one module, resolved through the registry rather than imported directly. |
| Durable domain contracts | `packages/contracts/<domain>/{enums,models,dtos,commands,queries,events,services}.ts` | Framework-free, versioned (`@asap/contracts`, currently `1.0.0`) restatement of the service surface as the literal target for the future ASP.NET Core API. Documentation-only — no runtime implementation. Each method is annotated in-source with its required `Permission` and REST endpoint, e.g. `packages/contracts/quality/services.ts`. |

`src/services/**` interfaces are the ones the UI actually calls; `packages/contracts/**`
is the forward-looking restatement used to plan the backend. Section 6 maps
one to the other.

## 2. Command vs. query convention

Every method below is classified:

- **Query** — read-only, safe to retry, no side effects, backs a `PageState`
  loading/content transition.
- **Command** — mutates state, expected to be idempotent only where the
  underlying REST verb is `PUT`/`PATCH`/`DELETE`; `POST` commands are treated
  as non-idempotent unless noted.

Error cases follow one shared shape everywhere: `ServiceError` from
`src/services/http.ts` (`{ code, message, details? }`, matching `ApiError` in
`src/services/types.ts`) for module services, or the promise simply rejects
with `Error("<Entity> not found")` in the simpler adapters (`projectService`,
`automation/index.ts`). The durable contract's equivalent is `ApiError` /
`ProblemDetails` in `packages/contracts/common/errors.ts` (see 09-api-contracts.md
§7 for the wire format). Unless a method's table row says otherwise, assume:

- `not_found` — the referenced id does not exist.
- `validation_failed` — malformed input (bad enum value, missing field).
- transient transport failure — surfaced by `createRepository`'s simulated
  retry/backoff (`<resource>.<operation>_failed` after `retries` attempts).

Permissions are `Permission` values from `src/shared/enums/index.ts` (identical
in shape and value to `packages/contracts/common/enums.ts`). Where a service
predates the Volume 3 permission pass and does not check permissions in the UI
layer, the table lists the permission implied by the `PageState`/`ActionButton`
callers (see `docs/11-permission-model.md` §11.7–11.9) rather than one enforced
inside the service file itself — enforcement is a `PageState`/`ActionButton`
concern, not a service concern, until the real API adds server-side checks.

## 3. Core / cross-cutting services

### 3.1 `src/shared/services/contracts.ts` — `SharedServiceMap`

Resolved exclusively via `getService("<key>")` / `registerService()` /
`registerServices()` in `src/shared/services/registry.ts`. Bootstrapped in
`src/services/core/index.ts` (`bootstrapPlatformServices()`), which today only
registers `notificationService`; every other key in `SharedServiceMap` is
declared for forward compatibility and is not yet backed by an adapter in this
codebase (calling `getService()` for an unregistered key throws
`"[services] "<key>" is not registered."`).

| Interface | Method | Kind | Returns | Permission | Endpoint (future) | Events |
| --- | --- | --- | --- | --- | --- | --- |
| `ActivityService` | `list(params?)` | query | `Paginated<Activity>` | `Permission.ProjectRead` | `GET /api/v1/activities` | — |
| | `listForEntity(entityType, entityId, params?)` | query | `Paginated<Activity>` | `Permission.ProjectRead` | `GET /api/v1/activities/{entityType}/{entityId}` | — |
| `NotificationService` | `list(params?)` | query | `Paginated<Notification>` | none (session-scoped) | `GET /api/v1/notifications` | — |
| | `unreadCount()` | query | `number` | none | `GET /api/v1/notifications/unread-count` | — |
| | `markRead(ids)` | command | `void` | none | `PATCH /api/v1/notifications/read` | `notification.read` |
| | `markAllRead()` | command | `void` | none | `PATCH /api/v1/notifications/read-all` | `notification.read` (bulk) |
| | `dismiss(ids)` | command | `void` | none | `DELETE /api/v1/notifications` | `notification.dismissed` |
| | `subscribe(handler)` | query (stream) | unsubscribe fn | none | SSE/SignalR `GET /api/v1/notifications/stream` | `notification.created` |
| | `preferences()` | query | `Record<NotificationType, boolean>` | none | `GET /api/v1/notifications/preferences` | — |
| | `updatePreferences(prefs)` | command | `void` | none | `PATCH /api/v1/notifications/preferences` | `notification.preferences.updated` |
| `SearchService` | `global(term, limit?)` | query | `SearchResultItem[]` | none | `GET /api/v1/search?q=` | — |
| | `scoped(entityType, term, limit?)` | query | `SearchResultItem[]` | none | `GET /api/v1/search/{entityType}?q=` | — |
| | `suggestions(term)` | query | `string[]` | none | `GET /api/v1/search/suggestions?q=` | — |
| `AuditService` | `list(params?)` | query | `Paginated<AuditLog>` | `Permission.AuditRead` | `GET /api/v1/audit-log` | — |
| | `get(id)` | query | `AuditLog` | `Permission.AuditRead` | `GET /api/v1/audit-log/{id}` | — |
| | `export(params, format)` | command | `Blob` | `Permission.AuditRead` + `Permission.ReportExport` | `GET /api/v1/audit-log/export` | — |
| `FilterService` | `definitions(entityType)` | query | `FilterDefinition[]` | `Permission.ProjectRead` | `GET /api/v1/filters/{entityType}/definitions` | — |
| | `saved(entityType)` | query | `SavedFilter[]` | `Permission.ProjectRead` | `GET /api/v1/filters/{entityType}/saved` | — |
| | `save(filter)` | command | `SavedFilter` | `Permission.ProjectWrite` | `POST /api/v1/filters/{entityType}/saved` | `filter.saved` |
| | `remove(id)` | command | `void` | `Permission.ProjectWrite` | `DELETE /api/v1/filters/saved/{id}` | `filter.removed` |
| `SortingService` | `options(entityType)` | query | `{ field, label }[]` | `Permission.ProjectRead` | `GET /api/v1/filters/{entityType}/sort-options` | — |
| | `defaultSort(entityType)` | query | `SortDescriptor` | `Permission.ProjectRead` | `GET /api/v1/filters/{entityType}/default-sort` | — |
| `PaginationService` | `defaults(entityType)` | query | `{ page, pageSize }` | `Permission.ProjectRead` | `GET /api/v1/filters/{entityType}/pagination-defaults` | — |
| | `persist(entityType, pageSize)` | command | `void` | `Permission.ProjectRead` | `PATCH /api/v1/filters/{entityType}/pagination-defaults` | — |
| `ExportService` | `export(entityType, params, format)` | command | `Blob` | `Permission.ReportExport` | `GET /api/v1/{entityType}/export` | — |
| | `requestAsync(entityType, params, format)` | command | `ExportJob` | `Permission.ReportExport` | `POST /api/v1/{entityType}/export/jobs` (202) | `export.job.queued` |
| | `jobStatus(jobId)` | query | `ExportJob` | `Permission.ReportExport` | `GET /api/v1/export/jobs/{jobId}` | `export.job.completed` / `export.job.failed` |
| `UploadService` | `upload(file, options?)` | command | `Attachment` | `Permission.ProjectWrite` | `POST /api/v1/attachments` (multipart) | `attachment.uploaded` |
| | `uploadMany(files, options?)` | command | `Attachment[]` | `Permission.ProjectWrite` | `POST /api/v1/attachments/batch` | `attachment.uploaded` (per file) |
| | `abort(uploadId)` | command | `void` | `Permission.ProjectWrite` | `POST /api/v1/attachments/{uploadId}/abort` | — |
| `DownloadService` | `url(entityType, entityId)` | query | `string` | `Permission.ProjectRead` | `GET /api/v1/{entityType}/{entityId}/download-url` | — |
| | `fetchBlob(url)` | query | `Blob` | — (pre-signed URL) | `GET <signed url>` | — |
| `AttachmentService` | `list(entityType, entityId)` | query | `Attachment[]` | `Permission.ProjectRead` | `GET /api/v1/{entityType}/{entityId}/attachments` | — |
| | `remove(ids)` | command | `void` | `Permission.ProjectWrite` | `DELETE /api/v1/attachments` | `attachment.removed` |
| | `rename(id, fileName)` | command | `Attachment` | `Permission.ProjectWrite` | `PATCH /api/v1/attachments/{id}` | `attachment.renamed` |
| `ArtifactService` | `list(params?)` | query | `Paginated<Artifact>` | `Permission.ProjectRead` | `GET /api/v1/artifacts` | — |
| | `get(id)` | query | `Artifact` | `Permission.ProjectRead` | `GET /api/v1/artifacts/{id}` | — |
| | `remove(ids)` | command | `void` | `Permission.ProjectWrite` | `DELETE /api/v1/artifacts` | `artifact.removed` |
| `TagService` | `list(scope?)` | query | `Tag[]` | `Permission.ProjectRead` | `GET /api/v1/tags` | — |
| | `create(name, scope?)` | command | `Tag` | `Permission.ProjectWrite` | `POST /api/v1/tags` | `tag.created` |
| | `assign(entityType, entityId, tagIds)` | command | `void` | `Permission.ProjectWrite` | `POST /api/v1/{entityType}/{entityId}/tags` | `tag.assigned` |
| | `unassign(entityType, entityId, tagIds)` | command | `void` | `Permission.ProjectWrite` | `DELETE /api/v1/{entityType}/{entityId}/tags` | `tag.unassigned` |
| `LabelService` | `list(scope?)` | query | `Label[]` | `Permission.ProjectRead` | `GET /api/v1/labels` | — |
| | `create(label)` | command | `Label` | `Permission.SettingsManage` | `POST /api/v1/labels` | `label.created` |
| | `update(id, label)` | command | `Label` | `Permission.SettingsManage` | `PATCH /api/v1/labels/{id}` | `label.updated` |
| | `remove(ids)` | command | `void` | `Permission.SettingsManage` | `DELETE /api/v1/labels` | `label.removed` |
| `HistoryService` | `list(entityType, entityId, params?)` | query | `Paginated<HistoryEntry>` | `Permission.ProjectRead` | `GET /api/v1/{entityType}/{entityId}/history` | — |
| | `revert(entryId)` | command | `void` | `Permission.ProjectWrite` | `POST /api/v1/history/{entryId}/revert` | `history.reverted` |
| `CommentService` | `list(entityType, entityId)` | query | `Comment[]` | `Permission.ProjectRead` | `GET /api/v1/{entityType}/{entityId}/comments` | — |
| | `create(input)` | command | `Comment` | `Permission.ProjectWrite` | `POST /api/v1/{entityType}/{entityId}/comments` | `comment.created` |
| | `update(id, body)` | command | `Comment` | `Permission.ProjectWrite` | `PATCH /api/v1/comments/{id}` | `comment.updated` |
| | `resolve(id, resolved)` | command | `Comment` | `Permission.ProjectWrite` | `PATCH /api/v1/comments/{id}/resolve` | `comment.resolved` |
| | `remove(id)` | command | `void` | `Permission.ProjectWrite` | `DELETE /api/v1/comments/{id}` | `comment.removed` |
| `IntegrationService` | `list()` | query | `Integration[]` | `Permission.IntegrationManage` | `GET /api/v1/integrations` | — |
| | `connect(provider, payload)` | command | `Integration` | `Permission.IntegrationManage` | `POST /api/v1/integrations/{provider}/connect` | `integration.connected` |
| | `disconnect(id)` | command | `void` | `Permission.IntegrationManage` | `POST /api/v1/integrations/{id}/disconnect` | `integration.disconnected` |
| | `sync(id)` | command | `Integration` | `Permission.IntegrationManage` | `POST /api/v1/integrations/{id}/sync` | `integration.synced` |
| | `webhooks(integrationId?)` | query | `Webhook[]` | `Permission.IntegrationManage` | `GET /api/v1/integrations/{id}/webhooks` | — |
| | `createWebhook(input)` | command | `Webhook` | `Permission.IntegrationManage` | `POST /api/v1/webhooks` | `webhook.created` |
| | `removeWebhook(id)` | command | `void` | `Permission.IntegrationManage` | `DELETE /api/v1/webhooks/{id}` | `webhook.removed` |

### 3.2 `src/shared/services/registry.ts` — DI mechanics

- `registerService(key, implementation)` / `registerServices(services)` write
  into a module-private `Registry = Partial<SharedServiceMap>` object.
- `getService(key)` throws
  `[services] "<key>" is not registered. Register an adapter during bootstrap.`
  if nothing was registered — this is the seam the ASP.NET Core migration
  uses: bootstrap swaps `registerServices({ notificationService: httpNotificationService, ... })`
  for the in-memory ones and no consumer code changes.
- `isServiceRegistered(key)` lets a feature degrade gracefully instead of
  throwing (used defensively, not currently exercised in `src/services/**`).
- `src/services/core/index.ts` is the actual bootstrap entry point:
  `bootstrapPlatformServices()` is idempotent (`bootstrapped` guard), registers
  `notificationService`, and wires `connectJobNotifications()` so job phase
  transitions (`src/services/core/jobs.ts`) fan into the notification center.
  Module-level services (`automation/index.ts`, `security/index.ts`, etc.) are
  **not** routed through this registry — they are imported directly by feature
  hooks (`export const testSuiteService = ...`, consumed as
  `import { testSuiteService } from "@/services/automation"`). Only the
  cross-cutting `SharedServiceMap` keys go through `getService`.

### 3.3 `src/services/core/jobs.ts` — `JobService`

Background/long-running-operation engine. Mirrors the SSE/SignalR surface the
ASP.NET Core API will expose for scans, executions, AI analysis, and report
generation (see `docs/09-api-contracts.md` §11 for the 202 + polling contract
this simulates).

| Method | Kind | Returns | Permission | Endpoint (future) | Events |
| --- | --- | --- | --- | --- | --- |
| `start(input: StartJobInput)` | command | `Job` (phase `queued`) | Permission of the triggering action (e.g. `Permission.ExecutionRun`) | `POST /api/v1/jobs` (202 Accepted, `Location: /jobs/{id}`) | `job.queued` |
| `get(id)` | query | `Job \| undefined` | matches triggering action | `GET /api/v1/jobs/{id}` | — |
| `list()` | query | `Job[]` | `Permission.ProjectRead` | `GET /api/v1/jobs` | — |
| `active()` | query | `Job[]` (excludes `report-ready`/`failed`/`cancelled`) | `Permission.ProjectRead` | `GET /api/v1/jobs?active=true` | — |
| `cancel(id)` | command | `void` | `Permission.ExecutionCancel` | `POST /api/v1/jobs/{id}/cancel` | `job.cancelled` |
| `clearFinished()` | command | `void` | `Permission.ProjectWrite` | `DELETE /api/v1/jobs/finished` | — |
| `subscribe(listener)` | query (stream) | unsubscribe fn | `Permission.ProjectRead` | SSE `GET /api/v1/jobs/stream` | `job.updated` (all jobs) |
| `subscribeToJob(id, listener)` | query (stream) | unsubscribe fn | matches triggering action | SSE `GET /api/v1/jobs/{id}/stream` | `job.phase.changed`, `job.updated` |

`Job.phase` walks `JOB_PHASE_SEQUENCE`: `queued → initializing → running →
processing → ai-analysis → completed → report-ready`, or terminates early into
`failed`/`cancelled`. Each transition appends a `JobLogEntry` and is the
frontend's model for the API's future job-polling/SSE contract.

### 3.4 `src/services/core/notifications.ts` — `notificationService` adapter

Concrete adapter for `NotificationService` (§3.1). Backed by
`sharedNotifications` seed data and `applyQuery`/`paginateItems` from
`src/services/core/repository.ts`. `connectJobNotifications()` subscribes to
`jobService` and calls `pushNotification()` on `queued`, `report-ready`, and
`failed` phase transitions, de-duplicated per `job.id:job.phase` via an
in-memory `announced` set — the client-side analogue of an idempotent event
consumer.

### 3.5 `src/services/core/repository.ts` — `Repository<T>` and `createRepository()`

Not a `SharedServiceMap` member; it is the generic in-memory backend engine
that most module services below are built on (directly, e.g.
`notificationService`, or via the module's own hand-rolled `applyQuery`
copies, e.g. `automation/index.ts`, `projectService.ts`). Its public surface —
`all`, `query`, `list`, `get`, `find`, `create`, `update`, `remove`,
`exportCsv`, `snapshot`, `reset`, `subscribe` — mirrors the REST resource
convention (`list/get/create/update/remove` ⇄ `GET (collection)/GET (item)/
POST/PATCH/DELETE`) so an HTTP-backed `Repository<T>` can replace it with no
feature-module changes. `transport()` simulates latency (`latency: [min,max]`
ms), deterministic failure injection (`failureRate`, seeded per resource name
via `seeded()`), and retry with exponential backoff (`retries`), surfacing
`ServiceError({ code: "<resource>.<operation>_failed" })` on exhaustion —
the model for the real API's retry/idempotency semantics (09 §9–§10).

## 4. `src/services/http.ts` — transport placeholder

`request<T>(path, resolver, options?)` is the single seam every module-level
service adapter calls through. It currently `setTimeout`s for `LATENCY_MS`
(420ms default) and invokes `resolver()` locally; the migration note in the
file header is explicit: replace the body with
`fetch(`${API_BASE}${path}`)` and no UI code changes. `API_BASE = "/api"`
today; §2 of `docs/09-api-contracts.md` promotes this to `/api/v1`.
`ServiceError` (`{ code, message, details? }`) is the exception type every
adapter throws and every `PageState` error boundary expects. `paginate(items,
page, pageSize)` is the lightweight pagination helper used by the simpler
adapters (`automation/index.ts`, `projectService.ts`) as an alternative to
`paginateItems`/`applyQuery` in `core/repository.ts`.

## 5. Module services (by feature area)

Every interface below is declared and implemented in the same file
(`src/services/<module>/index.ts`), imported by feature hooks as e.g.
`import { testSuiteService } from "@/services/automation"`. Endpoints shown
are the literal path strings passed to `request()` in the current adapter —
these are the de-facto REST surface the ASP.NET Core API is expected to
reproduce (`API_BASE` prefix `/api` today, `/api/v1` in the target contract).
Types referenced are from the module's own `types.ts` unless noted.

### 5.1 Automation (`src/services/automation/index.ts`, `types.ts`)

| Interface | Key methods | Kind | Returns | Permission | Endpoint pattern | Events |
| --- | --- | --- | --- | --- | --- | --- |
| `AutomationDashboardService` | `getOverview(range?)` | query | `AutomationOverview` | `Permission.ProjectRead` | `GET /automation/overview` | — |
| `TestSuiteService` | `list/getById/create/update/duplicate/archive/remove/export` | mixed | `Paginated<TestSuite>` / `TestSuite` / `Blob` | read: `Permission.ProjectRead`; write: `Permission.ProjectWrite`; export: `Permission.ReportExport` | `GET|POST|PATCH /automation/suites[/…]`, `GET /automation/suites/export` | `automation.suite.created/updated/archived/removed` |
| `TestCaseService` | `list/getById/create/update/duplicate/remove/listPlans/export` | mixed | `Paginated<TestCase>` / `TestCase` / `TestPlan[]` / `Blob` | read: `Permission.ProjectRead`; write: `Permission.ProjectWrite`; export: `Permission.ReportExport` | `GET|POST|PATCH /automation/cases[/…]`, `GET /automation/plans` | `automation.case.created/updated/removed` |
| `ExecutionService` | `listRuns/getRun/start/cancel/restart/retryFailed/listQueue/dequeue/reprioritise/compare/subscribe/export` | mixed (queries + commands + stream) | `Paginated<TestRun>` / `ExecutionDetail` / `TestRun` / `QueueItem[]` / `RunComparison` / `Blob` | read: `Permission.ProjectRead`; `start`/`restart`/`retryFailed`: `Permission.ExecutionRun`; `cancel`/`dequeue`: `Permission.ExecutionCancel` | `GET /automation/runs`, `POST /automation/runs`, `POST /automation/runs/{id}/cancel`, `POST /automation/runs/{id}/restart`, `POST /automation/runs/{id}/retry-failed`, `GET /automation/queue`, `DELETE /automation/queue/{id}`, `PATCH /automation/queue/{id}/position`, `GET /automation/runs/compare`, SSE `GET /automation/runs/{id}/stream`, `GET /automation/runs/export` | `automation.run.started/completed/failed/cancelled`, `automation.queue.reprioritised` |
| `ScheduleService`* | CRUD + enable/run | mixed | `Schedule[]` / `Schedule` | read: `Permission.ProjectRead`; write: `Permission.ProjectWrite`; run: `Permission.ExecutionRun` | `GET|POST|PATCH|DELETE /automation/schedules[/{id}[/enabled|/run]]` | `automation.schedule.created/updated/removed/triggered` |
| Environment/lab service* | CRUD + variables | mixed | `TestEnvironment[]` / `BrowserTarget[]` / `DeviceTarget[]` | read: `Permission.ProjectRead`; write: `Permission.SettingsManage` | `GET|POST|PATCH|DELETE /automation/environments[/{id}[/variables[/{variableId}]]]` | `automation.environment.updated` |
| Artifact service* | `list/getById/remove` | mixed | `Artifact[]` / `Artifact` | read: `Permission.ProjectRead`; remove: `Permission.ProjectWrite` | `GET|DELETE /automation/artifacts[/{id}]` | `automation.artifact.removed` |
| `AutomationReport` service* | `list/export` | mixed | `AutomationReport[]` / `Blob` | read: `Permission.ReportRead`; export: `Permission.ReportExport` | `GET /automation/reports`, `GET /automation/reports/{id}/export` | — |
| AI generation service* | `generate/accept/dismiss` | mixed | `AiGenerationResult` / `void` | `Permission.ProjectWrite` | `POST /automation/ai/generate`, `POST /automation/ai/suggestions/{id}/accept`, `POST /automation/ai/suggestions/{id}/dismiss` | `automation.ai.suggestion.accepted/dismissed` |

\* Declared further down `automation/index.ts` (lines 437-661); interface name
follows the same `export interface <Name>Service` / `export const
<name>Service` pairing as the ones listed above in full.

### 5.2 Security (`src/services/security/index.ts`, `types.ts`)

| Interface | Purpose | Kind | Returns | Permission | Endpoint pattern | Events |
| --- | --- | --- | --- | --- | --- | --- |
| `SecurityDashboardService` | `getOverview(range?)` | query | `SecurityOverview` | `Permission.SecurityRead` | `GET /security/overview` | — |
| `AssetService` | asset inventory | query | `Paginated<SecurityAsset>` | `Permission.SecurityRead` | `GET /security/assets[/{id}]` | — |
| `AttackSurfaceService` | exposure inventory | query | `Paginated<SurfaceEntry>` | `Permission.SecurityRead` | `GET /security/attack-surface` | — |
| `ScanService` | scan lifecycle | mixed | `SecurityScan[]`/`SecurityScan` | read: `Permission.SecurityRead`; `create`: `Permission.ExecutionRun`; `cancel`: `Permission.ExecutionCancel` | `GET /security/scans[/{id}[/logs]]`, `POST /security/scans`, `POST /security/scans/{id}/cancel` | `security.scan.started/completed/failed` |
| `WebSecurityService`, `ApiSecurityService`, `AuthenticationSecurityService`, `AuthorizationSecurityService`, `NetworkSecurityService` | domain-specific findings (shared `checks/findings/coverage` shape) | query | `SecurityCheck[]` / `Paginated<Vulnerability>` | `Permission.SecurityRead` | `GET /security/{domain}/checks|findings|coverage` | — |
| `DependencySecurityService` | SCA findings | query | `DependencyPackage[]` | `Permission.SecurityRead` | `GET /security/dependencies` | — |
| `SecretScannerService` | secret findings | query | `SecretFinding[]` | `Permission.SecurityRead` | `GET /security/secrets` | — |
| `ConfigurationService` | config drift checks | query | `ConfigurationCheck[]` | `Permission.SecurityRead` | `GET /security/configuration` | — |
| `CloudSecurityService`, `ContainerSecurityService` | CSPM/container posture | query | `CloudResourceFinding[]` / `ContainerFinding[]` | `Permission.SecurityRead` | `GET /security/cloud`, `GET /security/containers` | — |
| `ComplianceService` | frameworks/controls/mapping | query | `ComplianceFramework[]` | `Permission.SecurityRead` | `GET /security/compliance/{frameworkId}/controls`, `GET /security/compliance/mapping/{standard}` | — |
| `VulnerabilityService` | `list/getById/related/bulkUpdateStatus/assign/export/facets` | mixed | `Paginated<Vulnerability>` / `Vulnerability` / `Blob` | read: `Permission.SecurityRead`; `bulkUpdateStatus`/`assign`: `Permission.SecurityTriage`; `export`: `Permission.ReportExport` | `GET /security/vulnerabilities[/{id}[/related]]`, `PATCH` bulk status/assign, `GET /security/vulnerabilities/export` | `security.vulnerability.detected/statusChanged` |
| `EvidenceService` | evidence per finding | query | `Evidence[]` | `Permission.SecurityRead` | `GET /security/evidence/finding/{findingId}` | — |
| `RemediationService` | remediation tasks | mixed | `RemediationTask` | read: `Permission.SecurityRead`; `toggleChecklistItem`/`updateStatus`: `Permission.FixApply` | `GET /security/remediation/finding/{findingId}`, `PATCH /security/remediation/{taskId}/checklist`, `PATCH /security/remediation/{taskId}/status` | `security.remediation.updated` |
| `ExceptionService` | risk-acceptance exceptions | mixed | `SecurityException` | read: `Permission.SecurityRead`; `create`: `Permission.SecurityTriage`; `decide`: `Permission.FixApprove` | `GET /security/exceptions`, `POST /security/exceptions`, `PATCH /security/exceptions/{id}` (decide) | `security.exception.requested/decided` |
| `PolicyService` | policy toggles + risk matrix | mixed | `SecurityPolicy` / `RiskMatrixCell[]` | read: `Permission.SecurityRead`; `toggle`: `Permission.SecurityTriage` | `GET /security/policies`, `PATCH /security/policies/{id}` | `security.policy.violated` |
| `SecurityReportService` | `list/generate` | mixed | `SecurityReportDefinition[]` / `Blob` | read: `Permission.ReportRead`; `generate`: `Permission.ReportExport` | `GET /security/reports`, `POST /security/reports/generate` | — |

### 5.3 Quality (`src/services/quality/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint | Events |
| --- | --- | --- | --- | --- | --- | --- |
| `QualityDashboardService` | `getOverview(range?)` | query | `QualityOverview` | `Permission.ProjectRead` | `GET /quality/overview` | — |
| `QualityIssueService` | `list/facets/updateStatus/assign/export` | mixed | `Paginated<QualityIssue>` / `Blob` | read: `Permission.ProjectRead`; write: `Permission.ProjectWrite`; export: `Permission.ReportExport` | `GET /quality/issues`, `GET /quality/issues/facets`, `PATCH /quality/issues/status`, `PATCH /quality/issues/assign`, `GET /quality/issues/export` | `quality.issue.detected/statusChanged` |
| `QualityHotspotService` | `list(params?)` | query | `Paginated<QualityHotspot>` | `Permission.ProjectRead` | `GET /quality/hotspots` | — |
| `QualityGateService` | `rules/updateRule/rulesets` | mixed | `QualityGateRule[]` / `QualityRuleset[]` | read: `Permission.ProjectRead`; `updateRule`: `Permission.ProjectWrite` | `GET /quality/gates/rules`, `PATCH /quality/gates/rules/{id}`, `GET /quality/gates/rulesets` | `quality.gate.breached` |

(`packages/contracts/quality/services.ts` restates this module verbatim under
`/api/v1/quality/...` — see §6.)

### 5.4 AI Security Intelligence (`src/services/ai-security/index.ts`, `types.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint pattern | Events |
| --- | --- | --- | --- | --- | --- | --- |
| `AiDashboardService` | `getOverview(range?)` | query | `AiDashboardOverview` | `Permission.SecurityRead` | `GET /ai-security/overview` | — |
| `InvestigationService` | `list/getById/updateStatus/assign/pin/addNote/export` | mixed | `Paginated<AiInvestigation>` / `AiInvestigationDetail` / `Blob` | read: `Permission.SecurityRead`; triage ops: `Permission.SecurityTriage`; export: `Permission.ReportExport` | `GET /ai-security/investigations[/{id}[/detail\|/related]]`, `PATCH .../status`, `.../assign`, `POST .../{id}/pin`, `POST .../{id}/notes` | `ai.investigation.updated` |
| `AiFindingService` | `list/markFalsePositive/promoteToInvestigation` | mixed | `Paginated<AiFinding>` / `AiInvestigation` | read: `Permission.SecurityRead`; write: `Permission.SecurityTriage` | `GET /ai-security/findings`, `PATCH .../false-positive`, `POST .../{id}/promote` | `ai.finding.promoted` |
| `RootCauseService` | `get/regenerate` | mixed | `RootCauseAnalysis` | read: `Permission.SecurityRead`; `regenerate`: `Permission.SecurityTriage` | `GET /ai-security/root-cause/{investigationId}` | `ai.rootCause.regenerated` |
| `ThreatModelService`, `AttackChainService` | `list/getById[/threats]` | query | `ThreatModel[]` / `AttackChain[]` | `Permission.SecurityRead` | `GET /ai-security/threat-models[/{id}[/heatmap]]`, `GET /ai-security/attack-chains[/{id}]` | — |
| `RecommendationService` (`aiRecommendationService`) | `list/setApproval/toggleVerification` | mixed | `AiRecommendation` | read: `Permission.SecurityRead`; `setApproval`: `Permission.FixApprove`; `toggleVerification`: `Permission.FixApply` | `GET /ai-security/recommendations`, `PATCH .../{id}/approval`, `PATCH .../{id}/verification/{itemId}` | `ai.recommendation.approved/rejected` |
| `AiRemediationService` | plan list + approval + notes + checklist | mixed | `RemediationPlan` | read: `Permission.SecurityRead`; write: `Permission.FixApprove`/`Permission.FixApply` | `GET|PATCH /ai-security/remediation[/{id}[/approval\|/notes\|/checklist/{listId}/{itemId}]]` | `ai.remediation.approved` |
| `RiskMatrixService` | `get(params?)` | query | `RiskMatrix` | `Permission.SecurityRead` | `GET /ai-security/risk-matrix[/{likelihood}/{impact}]` | — |
| `DeveloperAssistantService`, `ExecutiveAssistantService` | `generate(investigationId, kind)` + history | command + query | `GeneratedArtifact` | `Permission.SecurityTriage` (developer) / `Permission.SecurityRead` (executive) | `POST /ai-security/assistants/{developer\|executive}/generate`, `GET .../{investigationId}/history` | `ai.artifact.generated` |
| `KnowledgeService` | `list/getById/bookmark` | mixed | `KnowledgeArticle` | read: `Permission.SecurityRead`; `bookmark`: `Permission.SecurityTriage` | `GET /ai-security/knowledge[/{id}]`, `PATCH .../{id}/bookmark` | — |
| `EvidenceExplorerService`, `AiTimelineService` | evidence + timeline per investigation | query | `Evidence[]` / timeline entries | `Permission.SecurityRead` | `GET /ai-security/evidence?investigation=`, `GET /ai-security/timeline/{investigationId}` | — |
| `AiReportService` | `definitions/generate` | mixed | `AiReportDefinition[]` / `Blob` | read: `Permission.ReportRead`; `generate`: `Permission.ReportExport` | `GET /ai-security/reports`, `POST /ai-security/reports/{id}/generate` | — |
| `AiSettingsService` | `get/toggleProvider/updateThresholds` | mixed | `AiSettings` | `Permission.SettingsManage` | `GET /ai-security/settings`, `PATCH /ai-security/settings/providers/{id}`, `PATCH /ai-security/settings/notifications/{id}` | `ai.settings.updated` |

### 5.5 SEO Intelligence (`src/services/seo/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint pattern |
| --- | --- | --- | --- | --- | --- |
| `SeoDashboardService` | `getOverview` | query | `SeoOverview` | `Permission.ProjectRead` | `GET /seo/overview` |
| `SeoAuditService` | audit lifecycle: `run/pause/resume/cancel/save/logs/pages` | mixed | `SeoAudit` | read: `Permission.ProjectRead`; lifecycle ops: `Permission.ExecutionRun`/`Permission.ExecutionCancel` | `POST|GET /seo/audits/{id}/...` |
| `TechnicalSeoService`, `ContentIntelligenceService` | domain checks | query | grouped findings | `Permission.ProjectRead` | `GET /seo/technical/{group}`, `GET /seo/content/{pageId}` |
| `AiSeoAdvisorService` | `accept/reject/explain` | command | advisory item | `Permission.ProjectWrite` (accept/reject); read for explain | `PATCH /seo/advisor/{id}/accept|reject`, `GET /seo/advisor/{subjectId}/explain` |
| `SchemaService`, `PerformanceService`, `AccessibilityService`, `SearchVisibilityService` | domain findings | query | domain models | `Permission.ProjectRead` | `GET /seo/schema[/{id}]`, `/seo/performance`, `/seo/accessibility`, `/seo/visibility` |
| `SeoIssueService` | `list/updateStatus/assign/recheck/compare/history` | mixed | `SeoIssue` | read: `Permission.ProjectRead`; write: `Permission.ProjectWrite` | `GET|PATCH /seo/issues[/{id}[/status\|/assign\|/recheck\|/compare\|/history]]` |
| `OptimizationTaskService` | CRUD + status/assign | mixed | `OptimizationTask` | `Permission.ProjectWrite` | `GET|POST|PATCH|DELETE /seo/tasks[/{id}[/status\|/assign]]` |
| `CompetitorService` | `list/track` | mixed | `Competitor[]` | read: `Permission.ProjectRead`; `track`: `Permission.ProjectWrite` | `GET /seo/competitors[/{id}[/track]]` |
| `SeoReportService` | `list/download/generate` | mixed | `SeoReport[]` / `Blob` | read: `Permission.ReportRead`; `download`/generate: `Permission.ReportExport` | `GET /seo/reports[/{id}[/download]]` |
| `SeoSettingsService` | `get/update` | mixed | `SeoSettings` | `Permission.SettingsManage` | `GET|PATCH /seo/settings` |

### 5.6 Release Readiness (`src/services/release/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint pattern |
| --- | --- | --- | --- | --- | --- |
| `ReleaseDashboardService` | `getOverview` | query | `ReleaseOverview` | `Permission.ProjectRead` | `GET /release/overview` |
| `AssessmentService` | CRUD on release assessments | mixed | `ReleaseAssessment` | read: `Permission.ProjectRead`; write: `Permission.ProjectWrite` | `GET|POST|PATCH /release/assessments[/{id}]`, `GET /release/{assessmentId}/checks/{category}[/summary]`, `GET /release/checks/{category}/export` |
| `ReadinessScoreService` | `get/breakdown/simulate/trend` | query | `ReadinessScore` | `Permission.ProjectRead` | `GET /release/{assessmentId}/readiness[/breakdown\|/simulate\|/trend]` |
| `QualityGateService` (release) | `list/override` | mixed | `ReleaseGate` | read: `Permission.ProjectRead`; `override`: `Permission.FixApprove` | `GET /release/{assessmentId}/gates`, `POST /release/gates/{id}/override` |
| `PipelineService` | `get/run/cancel/log` | mixed | `ReleasePipeline` | read: `Permission.ProjectRead`; `run`: `Permission.ExecutionRun`; `cancel`: `Permission.ExecutionCancel` | `GET /release/{assessmentId}/pipeline`, `POST .../run`, `POST .../cancel`, `GET /release/pipeline/{stageId}/log` |
| `ApprovalService` | `list/sign/comment` | mixed | `ReleaseApproval` | read: `Permission.ProjectRead`; `sign`: `Permission.FixApprove` | `GET /release/{assessmentId}/approvals`, `POST /release/approvals/{id}/sign`, `POST /release/{assessmentId}/comments` |
| `BusinessValidationService`, `AccessibilityService`, `SeoService` (release-scoped criteria adapters) | `checks/summary` | query | criteria results | `Permission.ProjectRead` | shared `criteriaAdapter("<domain>")` — same shape as `DomainSecurityService` |
| `PerformanceService` (release) | `vitals/budgets` | query | Web Vitals + budgets | `Permission.ProjectRead` | `GET /release/{assessmentId}/performance/vitals|budgets` |
| `ComplianceService` (release) | `frameworks` | query | `ComplianceFramework[]` | `Permission.SecurityRead` | `GET /release/{assessmentId}/compliance/frameworks` |
| `RiskService` | `list/heatmap/distribution` | query | risk items | `Permission.ProjectRead` | `GET /release/{assessmentId}/risks[/heatmap\|/distribution]` |
| `DeploymentChecklistService` | `list/toggle/progress` | mixed | checklist items | `Permission.ProjectWrite` | `GET /release/{assessmentId}/checklist`, `PATCH /release/checklist/{id}`, `GET .../progress` |
| `CertificateService` | `get/issue/download` | mixed | `ReleaseCertificate` | read: `Permission.ProjectRead`; `issue`: `Permission.FixApprove` | `GET /release/certificates/{id}`, `GET /release/{assessmentId}/certificate`, `POST .../issue`, `GET /release/certificates/{id}/download` |
| `ReleaseHistoryService` | `list` | query | `ReleaseHistoryEntry[]` | `Permission.ProjectRead` | `GET /release/history` |
| `ReleaseReportService` | `generate` | command | `Blob` | `Permission.ReportExport` | `POST /release/reports/{definitionId}/generate` |
| `ReleaseSettingsService` | `policies/evidence` | mixed | `ReleasePolicy[]` | `Permission.SettingsManage` | `GET|PATCH /release/policies/{id}`, `GET /release/{assessmentId}/evidence` |

### 5.7 Remediation (Fix Center) (`src/services/remediation/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint pattern |
| --- | --- | --- | --- | --- | --- |
| `RemediationDashboardService` | `getOverview` | query | `RemediationOverview` | `Permission.ProjectRead` | `GET /remediation/overview` |
| `FindingExplorerService` | `list/getById/timeline/favorite` | mixed | `Paginated<Finding>` / `Finding` | read: `Permission.ProjectRead`; `favorite`: `Permission.ProjectWrite` | `GET /remediation/findings[/{id}[/timeline]]`, `PATCH .../favorite` |
| `RemediationRootCauseService`, `AiExplanationService` | `get/explain` | query | analysis text | `Permission.ProjectRead` | `GET /remediation/{id}/root-cause`, `GET /remediation/{id}/explain` |
| `SourceExplorerService`, `DiffViewerService` | `source/file/diff` | query | source snippets / diff | `Permission.ProjectRead` | `GET /remediation/{id}/source[/file]`, `GET /remediation/{id}/diff` |
| `FixWorkspaceService` | `get/generate/select/decide` | mixed | `FixCandidate` | read: `Permission.ProjectRead`; `generate`: `Permission.FixApply`; `decide`: `Permission.FixApprove` | `GET /remediation/{id}/fix`, `POST .../fix/generate`, `PATCH .../fix/select`, `PATCH .../fix/decide` |
| `PatchGeneratorService` | `get` | query | patch text | `Permission.ProjectRead` | `GET /remediation/{id}/patch` |
| `RemediationVerificationService` | `get/rerun` | mixed | verification result | read: `Permission.ProjectRead`; `rerun`: `Permission.ExecutionRun` | `GET /remediation/{id}/verification`, `POST .../verification/rerun` |
| `RegressionService`, `RemediationRiskService`, `ImpactAnalysisService` | `get/related` | query | analysis payloads | `Permission.ProjectRead` | `GET /remediation/{id}/regression|risk|impact|related` |
| `LearningService` | `list/rate` | mixed | `LearningEntry[]` | read: `Permission.ProjectRead`; `rate`: `Permission.ProjectWrite` | `GET /remediation/learning/{id}`, `POST .../rate` |
| `RemediationHistoryService`, `RemediationReportService`, `RemediationSettingsService` | history / reports / settings | mixed | domain lists | `Permission.ProjectRead`/`Permission.SettingsManage` | `GET /remediation/history`, `GET /remediation/reports`, `GET|PATCH /remediation/settings` |

### 5.8 Reports (`src/services/reports/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint |
| --- | --- | --- | --- | --- | --- |
| `ReportCatalogueService` | `list/getById/preview` | query | `Paginated<ReportDefinition>` / `ReportDefinition` | `Permission.ReportRead` | `GET /reports/catalogue[/{id}[/preview]]` |
| `ScheduledReportService` | CRUD + `enabled` toggle | mixed | `ScheduledReport` | read: `Permission.ReportRead`; write: `Permission.SettingsManage` | `GET|POST|PATCH|DELETE /reports/scheduled[/{id}[/enabled]]` |
| `GeneratedReportService` | `list/getById/download` | mixed | `GeneratedReport` / `Blob` | read: `Permission.ReportRead`; `download`: `Permission.ReportExport` | `GET /reports/generated[/{id}[/download]]` |

### 5.9 Team (`src/services/team/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint |
| --- | --- | --- | --- | --- | --- |
| `TeamMemberService` | CRUD + activity + comments + attachments | mixed | `TeamMember` | read: `Permission.ProjectRead`; write: `Permission.TeamManage` | `GET|PATCH /team/members/{id}[/activity\|/comments[/{commentId}]\|/attachments[/{attachmentId}]]` |
| `TeamGroupService` | list/CRUD groups | mixed | `TeamGroup[]` | `Permission.TeamManage` | `GET|POST|PATCH|DELETE /team/groups[/{id}]` |
| `InvitationService` | `list/create/resend/revoke` | mixed | `Invitation` | `Permission.TeamManage` | `GET|POST /team/invitations`, `POST /team/invitations/{id}/resend`, `DELETE /team/invitations/{id}` |
| `PermissionMatrixService` | `get/update` | mixed | role × permission matrix | `Permission.TeamManage` | `GET|PATCH /team/permission-matrix` |

### 5.10 Platform Settings (`src/services/platform-settings/index.ts`)

| Interface | Methods | Kind | Returns | Permission | Endpoint |
| --- | --- | --- | --- | --- | --- |
| `OrganizationService`, `PreferencesService` | `get/update` | mixed | org/user preferences | `Permission.SettingsManage` | `GET|PATCH /settings/organization`, `/settings/preferences` |
| `NotificationSettingsService` | `get/update` | mixed | notification config | `Permission.SettingsManage` | `GET|PATCH /settings/notifications` |
| `IntegrationSettingsService` | `list/connect/disconnect` | mixed | `Integration[]` | `Permission.IntegrationManage` | `GET /settings/integrations`, `POST .../{id}/connect`, `POST .../{id}/disconnect` |
| `ApiKeyService` | `list/create/rotate/revoke` | mixed | `ApiKey` | `Permission.SettingsManage` | `GET|POST /settings/api-keys`, `POST .../{id}/rotate`, `POST .../{id}/revoke` |
| `AuditLogService` | `list` | query | `Paginated<AuditLog>` | `Permission.AuditRead` | `GET /settings/audit-log` |
| `SecuritySettingsService` | `get/update` | mixed | security policy config | `Permission.SettingsManage` | `GET|PATCH /settings/security` |
| `SubscriptionService`, `UsageQuotaService` | `get/update` | mixed | plan + quota data | `Permission.SettingsManage` | `GET /settings/subscription`, `GET|PATCH /settings/quotas[/{id}]` |
| `FeatureFlagService` | `list/toggle/rollout` | mixed | `FeatureFlag[]` | `Permission.SettingsManage` | `GET /settings/feature-flags`, `PATCH .../{id}/toggle`, `PATCH .../{id}/rollout` |
| `TenantService` | `list/suspend/activate` | mixed | `Tenant[]` | `Permission.SettingsManage` | `GET /settings/tenants`, `POST .../{id}/suspend`, `POST .../{id}/activate` |
| `BackupService` | `list/restore` | mixed | `Backup[]` | `Permission.SettingsManage` | `GET /settings/backups`, `POST .../{id}/restore` |
| `SettingApprovalService` | `list/approve/reject` | mixed | `SettingApproval[]` | `Permission.FixApprove` | `GET /settings/approvals`, `POST .../{id}/approve`, `POST .../{id}/reject` |

### 5.11 Search, Home, Project, Dashboard, Auth (top-level `src/services/*`)

| File | Interface | Methods | Kind | Returns | Permission | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `src/services/search/index.ts` | `GlobalSearchService` | `search(query, limitPerGroup?)` | query | `SearchGroup[]` | none (fan-out honours each underlying module's own read permission) | Fans out to `projectService`, `vulnerabilityService` (`security`), `testCaseService` (`automation`), `findingExplorerService` (`remediation`), `reportCatalogueService` (`reports`), plus `pageRegistry` for static pages. Each branch wrapped in `safe()` so one failing module cannot break the palette — the client-side analogue of the future API's per-source timeout/circuit breaker in a federated `/search` gateway. |
| `src/services/home/index.ts`, `types.ts`, `actions.ts` | `HomeService` (composed from `actions.ts` handlers) | mission/copilot actions: dispatch suggested action, fetch workspace snapshot, list quick actions | mixed | `WorkspaceSnapshot`, `SuggestedAction[]`, action outcomes | `Permission.ProjectRead` (snapshot) / `Permission.ExecutionRun` (dispatch) | Frontend analogue of `packages/contracts/mission/services.ts` `MissionService` — see §6. |
| `src/services/projectService.ts` | `ProjectService` | `list/getById/create/archive/export` | mixed | `Paginated<Project>` / `Project` / `Blob` | read: `Permission.ProjectRead`; `create`: `Permission.ProjectWrite`; `archive`: `Permission.ProjectDelete`; `export`: `Permission.ReportExport` | `GET /projects`, `GET /projects/{id}`, `POST /projects`, `POST /projects/{id}/archive`, `GET /projects/export`. Error case: `getById` throws plain `Error("Project not found")` (not `ServiceError`) — an inconsistency to close when the HTTP adapter lands. |
| `src/services/dashboardService.ts` | `DashboardService` | `getOverview(range?)/getActivities(limit?)/getHealth()` | query | `DashboardOverview` / `ActivityItem[]` / `SystemHealthComponent[]` | `Permission.ProjectRead` | `GET /dashboard/overview`, `GET /dashboard/activities`, `GET /dashboard/health`. Purely aggregating — no commands. |
| `src/services/authService.ts` | `AuthService` | `signIn/signInWithSso/signOut/getSession` | command / command / command / query | `Session` / `Session` / `void` / `Session \| null` | none (public/session-bootstrap) | `POST /auth/sign-in`, `POST /auth/sso/{provider}`, `POST /auth/sign-out`, `GET /auth/session`. Persists to `localStorage` under `asap.session`; error case: `signIn` throws `Error("Invalid credentials. Password must be at least 8 characters.")` for short passwords (placeholder validation, not real auth). |

## 6. Frontend service → contracts module → future backend service

| Frontend service (`src/services/**`) | `packages/contracts` module | Future ASP.NET Core service (see `docs/14-backend-roadmap.md`) |
| --- | --- | --- |
| `authService` (`src/services/authService.ts`) | `packages/contracts/auth/*` (`AuthService`, `SignInRequest/Response`, `MfaChallenge*`, `AuthEvent`) | `Identity.Api` / `AuthenticationService` |
| `projectService` (`src/services/projectService.ts`) | `packages/contracts/project/*` (`ProjectService`, `CreateProjectRequest`, `ProjectEvent`) | `Projects.Api` / `ProjectService` |
| `dashboardService` | `packages/contracts/mission/*` (`MissionService.getWorkspaceSnapshot`) + per-module dashboard queries | `Workspace.Api` aggregation endpoint (BFF-style) |
| `home` module (`src/services/home/*`) | `packages/contracts/mission/*` (`MissionService.start/getById/cancel/getSuggestedActions/dispatchAction`) | `Missions.Api` / `MissionOrchestrationService` |
| `automation` module | *(not yet split out under `packages/contracts`; modeled on the same `commands/queries/events/services` shape as `quality`/`security`)* | `Automation.Api` / `TestExecutionService` |
| `security` module | `packages/contracts/security/*` (`SecurityEvent`, `ScanStarted/Completed/Failed`, `VulnerabilityDetected/StatusChanged`, `SecurityException*`, `SecurityPolicyViolated`) | `Security.Api` / `VulnerabilityManagementService` |
| `ai-security` module | `packages/contracts/ai/*` (`AiDashboardService`, `AiInvestigationService`, ..., `AiSettingsService`) | `AiSecurity.Api` / `ThreatIntelligenceService` |
| `quality` module | `packages/contracts/quality/*` (`QualityDashboardService`, `QualityIssueService`, `QualityHotspotService`, `QualityGateService`, `QualityEvent`) | `Quality.Api` / `CodeQualityService` |
| `seo` module | *(not yet split out under `packages/contracts`)* | `Seo.Api` / `SeoIntelligenceService` |
| `release` module | *(not yet split out under `packages/contracts`)* | `Release.Api` / `ReleaseReadinessService` |
| `remediation` module | *(not yet split out under `packages/contracts`; conceptually a `FixWorkspaceService` alongside `security`'s `RemediationService`)* | `Remediation.Api` / `FixOrchestrationService` |
| `reports` module | shared across domains via each module's own report DTOs | `Reports.Api` / `ReportGenerationService` |
| `team` / `platform-settings` modules | `packages/contracts/workspace/*` (`WorkspaceService.listMembers/inviteMember/removeMember/updateMemberRole`) for membership; settings remain workspace-scoped configuration | `Workspace.Api` / `MembershipService`, `Settings.Api` |
| `src/shared/services/contracts.ts` (`SharedServiceMap`) | `packages/contracts/common/*` (`Paginated`, `QueryParams`, `ApiError`, `ProblemDetails`, `DomainEvent`, `Command`, `Query`) | shared middleware/infrastructure — pagination, problem-details, notification hub — not a single bounded-context service |
| `src/services/core/jobs.ts` (`JobService`) | `packages/contracts/common/messaging.ts` (`DomainEvent` envelope) generalised into a `Jobs.Api` contract | `Jobs.Api` / `JobOrchestrationService` (SSE/SignalR) |

`packages/contracts` currently covers five bounded contexts in full
(`auth`, `project`, `workspace`, `mission`, `quality`, `security`, plus shared
`ai`); the remaining `src/services/**` modules (`automation`, `seo`,
`release`, `remediation`, `reports`, `team`, `platform-settings`) have not yet
been promoted into `packages/contracts` and should follow the identical
`enums/models/dtos/commands/queries/events/services` file layout when they
are.
