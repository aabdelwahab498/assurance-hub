# 09 — API Contracts (Phase 6, documentation only)

Status: forward-looking specification for the ASP.NET Core backend that will
eventually satisfy `src/services/**` and `packages/contracts/**`. Nothing here
is implemented; this document is the REST contract derived from the frontend
service interfaces catalogued in `docs/08-service-contracts.md` and the
framework-free types in `packages/contracts/**`.

## 1. Base URL, versioning, contract semver

- Base URL: `https://api.<tenant-domain>/api/v1`. `src/services/http.ts`
  currently hardcodes `API_BASE = "/api"`; the target contract adds an
  explicit major version segment, `/api/v1`, so `API_BASE` becomes
  `/api/v1` when the fetch-based adapter replaces `request()`.
- Versioning strategy: URL-segment major version (`/api/v1`, `/api/v2`).
  Additive, backward-compatible changes (new optional fields, new endpoints)
  ship without a version bump. Breaking changes (removed/renamed fields,
  changed status codes, changed pagination shape) require a new major segment.
- Deprecation headers: any endpoint scheduled for removal returns
  `Deprecation: true`, `Sunset: <HTTP-date>`, and `Link: <replacement-url>; rel="successor-version"`
  on every response, starting the moment a replacement ships.
- Contract semver: the wire contract's version is pinned to
  `packages/contracts/package.json` (`@asap/contracts`, currently `1.0.0`).
  A `1.x.y` package release may only add fields/endpoints (matches `/api/v1`);
  a `2.0.0` package release accompanies the `/api/v2` cutover. Every response
  includes `X-Contract-Version: 1.0.0` so clients can detect skew against the
  `@asap/contracts` version they were built against.

## 2. Resource model

Resources map one-to-one to the modules in `docs/08-service-contracts.md` §5
and to the bounded contexts in `packages/contracts/**`: `auth`, `projects`,
`workspaces`, `missions`, `automation`, `security`, `ai-security` (`ai`),
`quality`, `seo`, `release`, `remediation`, `reports`, `team`, `settings`.
Every collection resource supports the pagination/filter/sort grammar in §4–§5;
every entity resource supports `GET /{id}`; mutating verbs are `POST` (create /
non-idempotent action), `PATCH` (partial update, idempotent), `PUT` (full
replace, idempotent — reserved, not currently used by any frontend adapter),
`DELETE` (remove, idempotent). Tenant and workspace identifiers are never part
of the path for tenant-scoped resources; they are derived from the
authenticated principal (§8) to prevent cross-tenant enumeration via path
manipulation.

## 3. Per-module endpoint tables

Each row: `Method Path` · request DTO · response DTO · permission ·
idempotency · status codes. DTOs reference `packages/contracts/<module>/dtos.ts`
where published; modules not yet split into `packages/contracts` reference the
frontend's own `types.ts` shape (see `docs/08-service-contracts.md` §5) as the
provisional DTO source.

### 3.1 Auth (`packages/contracts/auth`)

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `POST /api/v1/auth/sign-in` | `SignInRequest` | `SignInResponse` | none | no | 200, 400, 401, 429 |
| `POST /api/v1/auth/sign-out` | — (session cookie/bearer) | 204 | none | yes | 204, 401 |
| `POST /api/v1/auth/mfa/verify` | `MfaChallengeRequest` | `MfaChallengeResponse` | none | no | 200, 400, 401 |
| `POST /api/v1/auth/token/refresh` | `RefreshTokenRequest` | `RefreshTokenResponse` | none | no | 200, 401 |
| `GET /api/v1/auth/me` | — | `CurrentUserResponse` | none (session) | yes | 200, 401 |
| `POST /api/v1/auth/context/switch` | `SwitchContextRequest` | `SwitchContextResponse` | none (session) | no | 200, 403 |
| `POST /api/v1/auth/password/reset-request` | `PasswordResetRequest` | 202 | none | no | 202, 400 |
| `POST /api/v1/auth/password/reset-confirm` | `PasswordResetConfirmRequest` | 204 | none | no | 204, 400, 410 |
| `GET /api/v1/auth/sessions` | `userId` query | `Session[]` | `Permission.AuditRead` (self exempt) | yes | 200, 403 |
| `DELETE /api/v1/auth/sessions/{sessionId}` | — | 204 | none (owner) | yes | 204, 403, 404 |
| `GET /api/v1/auth/context` | — | `AuthContext` | none (session) | yes | 200, 401 |

### 3.2 Projects (`packages/contracts/project`)

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/projects` | `QueryParams` (query string, §5) | `ListProjectsResponse` (`Paginated<Project>`) | `Permission.ProjectRead` | yes | 200, 400 |
| `GET /api/v1/projects/{projectId}` | — | `Project` | `Permission.ProjectRead` | yes | 200, 404 |
| `POST /api/v1/projects` | `CreateProjectRequest` | `Project` | `Permission.ProjectWrite` | no | 201, 400, 409 |
| `PATCH /api/v1/projects/{projectId}` | `UpdateProjectRequest` | `Project` | `Permission.ProjectWrite` | yes | 200, 400, 404, 409 (ETag mismatch) |
| `POST /api/v1/projects/{projectId}/archive` | — | 204 | `Permission.ProjectDelete` | yes | 204, 404 |
| `GET /api/v1/projects/export` | `ExportProjectsRequest` | `Blob` (see §11) or `202` + job | `Permission.ReportExport` | yes | 200, 202, 400 |

### 3.3 Workspaces (`packages/contracts/workspace`)

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/workspaces` | `ListWorkspacesQueryParams` | `ListWorkspacesResponse` | `Permission.ProjectRead` | yes | 200 |
| `GET /api/v1/workspaces/{workspaceId}` | — | `Workspace` | `Permission.ProjectRead` | yes | 200, 404 |
| `POST /api/v1/workspaces` | `CreateWorkspaceRequest` | `Workspace` | `Permission.SettingsManage` | no | 201, 400 |
| `PATCH /api/v1/workspaces/{workspaceId}` | `UpdateWorkspaceRequest` | `Workspace` | `Permission.SettingsManage` | yes | 200, 404, 409 |
| `POST /api/v1/workspaces/{workspaceId}/archive` | — | 204 | `Permission.ProjectDelete` | yes | 204, 404 |
| `GET /api/v1/workspaces/{workspaceId}/members` | — | `ListWorkspaceMembersResponse` | `Permission.TeamManage` | yes | 200 |
| `POST /api/v1/workspaces/{workspaceId}/members/invite` | `InviteMemberRequest` | `WorkspaceMember` | `Permission.TeamManage` | no | 201, 400, 409 |
| `DELETE /api/v1/workspaces/{workspaceId}/members/{memberId}` | — | 204 | `Permission.TeamManage` | yes | 204, 404 |
| `PATCH /api/v1/workspaces/{workspaceId}/members/{memberId}/role` | `UpdateMemberRoleRequest` | `WorkspaceMember` | `Permission.TeamManage` | yes | 200, 404 |
| `GET /api/v1/workspaces/{workspaceId}/quotas` | — | `WorkspaceQuotaUsageResponse` | `Permission.SettingsManage` | yes | 200 |

### 3.4 Missions (`packages/contracts/mission`) — long-running orchestration

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `POST /api/v1/missions` | `StartMissionRequest` | `202` + `Mission` (see §11) | `Permission.ExecutionRun` | no (accepts `Idempotency-Key`, §10) | 202, 400 |
| `GET /api/v1/missions/{missionId}` | — | `Mission` | `Permission.ProjectRead` | yes | 200, 404 |
| `POST /api/v1/missions/{missionId}/cancel` | — | `Mission` | `Permission.ExecutionCancel` | yes | 200, 404, 409 |
| `GET /api/v1/missions/workspace-snapshot` | `workspaceId` query | `WorkspaceSnapshot` | `Permission.ProjectRead` | yes | 200 |
| `GET /api/v1/missions/suggested-actions` | `workspaceId` query | `SuggestedAction[]` | `Permission.ProjectRead` | yes | 200 |
| `POST /api/v1/missions/actions/{actionId}/dispatch` | — | `ActionOutcome` | `Permission.ExecutionRun` | no | 200, 404 |

### 3.5 Automation

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/automation/overview` | `range` query | `AutomationOverview` | `Permission.ProjectRead` | yes | 200 |
| `GET /api/v1/automation/suites` | `QueryParams` | `Paginated<TestSuite>` | `Permission.ProjectRead` | yes | 200 |
| `POST /api/v1/automation/suites` | `TestSuiteInput` | `TestSuite` | `Permission.ProjectWrite` | no | 201, 400 |
| `PATCH /api/v1/automation/suites/{id}` | `Partial<TestSuiteInput>` | `TestSuite` | `Permission.ProjectWrite` | yes | 200, 404, 409 |
| `DELETE /api/v1/automation/suites` (bulk, ids in body) | `{ ids: string[] }` | 204 | `Permission.ProjectWrite` | yes | 204, 400 |
| `GET /api/v1/automation/cases` | `QueryParams` | `Paginated<TestCase>` | `Permission.ProjectRead` | yes | 200 |
| `POST /api/v1/automation/runs` | `RunRequest` | `202` + `TestRun` | `Permission.ExecutionRun` | no (`Idempotency-Key`) | 202, 400 |
| `POST /api/v1/automation/runs/{id}/cancel` | — | 204 | `Permission.ExecutionCancel` | yes | 204, 404, 409 |
| `GET /api/v1/automation/runs/{id}` | — | `ExecutionDetail` | `Permission.ProjectRead` | yes | 200, 404 |
| `GET /api/v1/automation/runs/{id}/stream` | — | SSE `ExecutionDetail` frames | `Permission.ProjectRead` | yes | 200 (event-stream) |
| `GET /api/v1/automation/queue` | — | `QueueItem[]` | `Permission.ProjectRead` | yes | 200 |
| `PATCH /api/v1/automation/queue/{id}/position` | `{ position: number }` | `QueueItem[]` | `Permission.ExecutionRun` | yes | 200, 404 |
| `GET /api/v1/automation/runs/export` | `QueryParams` + `format` | `Blob` / 202 job | `Permission.ReportExport` | yes | 200, 202 |

### 3.6 Security

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/security/overview` | `range` query | `SecurityOverview` | `Permission.SecurityRead` | yes | 200 |
| `GET /api/v1/security/vulnerabilities` | `QueryParams` | `Paginated<Vulnerability>` | `Permission.SecurityRead` | yes | 200 |
| `GET /api/v1/security/vulnerabilities/{id}` | — | `Vulnerability` | `Permission.SecurityRead` | yes | 200, 404 |
| `PATCH /api/v1/security/vulnerabilities/bulk-status` | `{ ids: string[]; status: IssueStatus }` | 204 | `Permission.SecurityTriage` | yes | 204, 400 |
| `POST /api/v1/security/scans` | `{ name, profile, domains, targetIds, schedule? }` | `202` + `SecurityScan` | `Permission.ExecutionRun` | no (`Idempotency-Key`) | 202, 400 |
| `POST /api/v1/security/scans/{id}/cancel` | — | 204 | `Permission.ExecutionCancel` | yes | 204, 404, 409 |
| `POST /api/v1/security/exceptions` | `SecurityException` (minus system fields) | `SecurityException` | `Permission.SecurityTriage` | no | 201, 400 |
| `POST /api/v1/security/exceptions/{id}/decide` (mapped from `PATCH` in the frontend adapter — the durable contract exposes it as a state-transition action) | `{ status: ApprovalStatus; note? }` | `SecurityException` | `Permission.FixApprove` | yes | 200, 404, 409 |
| `PATCH /api/v1/security/remediation-tasks/{taskId}/status` | `{ status: IssueStatus }` | `RemediationTask` | `Permission.FixApply` | yes | 200, 404 |
| `GET /api/v1/security/reports` | `QueryParams` | `Paginated<SecurityReportDefinition>` | `Permission.ReportRead` | yes | 200 |
| `POST /api/v1/security/reports/generate` | `{ kind, format }` | `202` job or `SecurityReportDefinition` | `Permission.ReportExport` | no | 202, 400 |

### 3.7 AI Security Intelligence

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/ai/overview` | `range` query | `AiDashboardOverview` | `Permission.SecurityRead` | yes | 200 |
| `GET /api/v1/ai/investigations` | `QueryParams` | `Paginated<AiInvestigation>` | `Permission.SecurityRead` | yes | 200 |
| `GET /api/v1/ai/investigations/{id}` | — | `AiInvestigationDetail` | `Permission.SecurityRead` | yes | 200, 404 |
| `PATCH /api/v1/ai/investigations/status` | `{ ids: string[]; status: InvestigationStatus }` | 204 | `Permission.SecurityTriage` | yes | 204, 400 |
| `POST /api/v1/ai/investigations/{id}/notes` | `{ body: string }` | `AiNote` | `Permission.SecurityTriage` | no | 201, 404 |
| `PATCH /api/v1/ai/findings/false-positive` | `{ ids: string[]; value: boolean }` | 204 | `Permission.SecurityTriage` | yes | 204, 400 |
| `POST /api/v1/ai/findings/{id}/promote` | — | `AiInvestigation` | `Permission.SecurityTriage` | no | 201, 404 |
| `POST /api/v1/ai/investigations/{investigationId}/root-cause/regenerate` | — | `202` job or `RootCauseAnalysis` | `Permission.SecurityTriage` | no | 202, 200, 404 |
| `PATCH /api/v1/ai/recommendations/{id}/approval` | `{ status: ApprovalStatus }` | `AiRecommendation` | `Permission.FixApprove` | yes | 200, 404 |
| `POST /api/v1/ai/developer-assistant/generate` | `{ investigationId, kind }` | `202` job or `GeneratedArtifact` | `Permission.SecurityTriage` | no | 202, 200, 400 |
| `GET /api/v1/ai/risk-matrix` | `QueryParams` | `RiskMatrix` | `Permission.SecurityRead` | yes | 200 |
| `GET /api/v1/ai/settings` | — | `AiSettings` | `Permission.SettingsManage` | yes | 200 |
| `PATCH /api/v1/ai/settings/thresholds` | `Partial<AiSettings["thresholds"]>` | `AiSettings` | `Permission.SettingsManage` | yes | 200, 400 |

### 3.8 Quality (`packages/contracts/quality`)

| Method & path | Request | Response | Permission | Idempotent | Status codes |
| --- | --- | --- | --- | --- | --- |
| `GET /api/v1/quality/overview` | `range` query | `QualityOverview` | `Permission.ProjectRead` | yes | 200 |
| `GET /api/v1/quality/issues` | `QueryParams` | `Paginated<QualityIssue>` | `Permission.ProjectRead` | yes | 200 |
| `GET /api/v1/quality/issues/facets` | — | facet counts | `Permission.ProjectRead` | yes | 200 |
| `PATCH /api/v1/quality/issues/status` | `{ ids: ID[]; status: QualityIssueStatus }` | 204 | `Permission.ProjectWrite` | yes | 204, 400 |
| `PATCH /api/v1/quality/issues/assign` | `{ ids: ID[]; assignee: string }` | 204 | `Permission.ProjectWrite` | yes | 204, 400 |
| `GET /api/v1/quality/issues/export` | `QueryParams` + `format` | `Blob` / 202 job | `Permission.ReportExport` | yes | 200, 202 |
| `GET /api/v1/quality/hotspots` | `QueryParams` | `Paginated<QualityHotspot>` | `Permission.ProjectRead` | yes | 200 |
| `GET /api/v1/quality/gate/rules` | — | `QualityGateRule[]` | `Permission.ProjectRead` | yes | 200 |
| `PATCH /api/v1/quality/gate/rules/{id}` | `Partial<QualityGateRule>` | `QualityGateRule` | `Permission.ProjectWrite` | yes | 200, 404 |
| `GET /api/v1/quality/gate/rulesets` | — | `QualityRuleset[]` | `Permission.ProjectRead` | yes | 200 |

### 3.9 SEO, Release, Remediation, Reports, Team, Settings

These follow the identical `<module>/{overview, entity-collections, entity
actions}` pattern seen above, rooted respectively at `/api/v1/seo`,
`/api/v1/release`, `/api/v1/remediation`, `/api/v1/reports`, `/api/v1/team`,
`/api/v1/settings`. See `docs/08-service-contracts.md` §5.5–§5.10 for the
per-interface method list, permission, and path pattern each endpoint is
derived from; those tables already enumerate the method, request/response
shape, and permission per resource and are not repeated here to avoid drift
between two documents describing the same not-yet-built surface.

## 4. Pagination contract

Mirrors `Paginated<T>` (`packages/contracts/common/primitives.ts`, identical
to `src/shared/types`):

```json
{ "items": [ /* T[] */ ], "page": 1, "pageSize": 25, "total": 214 }
```

Query parameters: `page` (1-based, default 1), `pageSize` (default varies per
resource, typically 8-50, capped at 200 server-side). Requests exceeding the
cap return `400` with `ProblemDetails.code = "validation_failed"`. List
endpoints always return the shape above, never a bare array, so clients never
special-case pagination presence.

## 5. Filtering and sorting query grammar

Mirrors `QueryParams` (`packages/contracts/common/primitives.ts`):

| Query param | Meaning | Example |
| --- | --- | --- |
| `search` | free-text quick search across the resource's indexed fields | `?search=payment%20timeout` |
| `sortBy` | field name | `?sortBy=updatedAt` |
| `sortDir` | `asc` \| `desc` (`SortDirection`) | `?sortDir=desc` |
| `filters[<field>]` | exact match; repeat the key or comma-join for an implicit `in` | `?filters[severity]=critical,high&filters[status]=open` |

Advanced filters beyond exact/`in` match use `FilterDescriptor`
(`{ field, operator, value }`) posted to `POST /api/v1/{resource}/query` for
resources whose filter grammar cannot be expressed in a query string
(operators: `eq`, `neq`, `contains`, `startsWith`, `in`, `gt`, `gte`, `lt`,
`lte`, `between` — `FilterOperator` in `packages/contracts/common/primitives.ts`).
Saved/shared filter definitions are served through the shared `FilterService`
contract (`docs/08-service-contracts.md` §3.1): `GET /api/v1/filters/{entityType}/definitions`.

## 6. Resource representation and ETag / optimistic concurrency

Every entity response includes an `ETag` header derived from the resource's
version/updatedAt. `PATCH`/`PUT` requests must send `If-Match: <etag>`; a
mismatch returns `412 Precondition Failed` with `ProblemDetails.code =
"conflict"`. Clients that omit `If-Match` on a `PATCH` receive `428
Precondition Required` for resources flagged as concurrency-sensitive
(release approvals, security exceptions, quality gate rules, settings
approvals — anywhere two operators can plausibly race). List/read endpoints
also support `If-None-Match` for cache revalidation (`304 Not Modified`).

## 7. Error contract — RFC 7807 Problem Details

All non-2xx responses use `application/problem+json`, matching
`ProblemDetails` in `packages/contracts/common/errors.ts`:

```json
{
  "type": "https://docs.asap.dev/errors/validation_failed",
  "title": "Validation failed",
  "status": 400,
  "detail": "pageSize must be between 1 and 200.",
  "instance": "/api/v1/security/vulnerabilities",
  "code": "validation_failed",
  "errors": { "pageSize": ["must be between 1 and 200"] },
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

`code` is always one of `ErrorCode` (`packages/contracts/common/errors.ts`),
which is the wire-level counterpart of `ServiceError.code` in
`src/services/http.ts`:

| `code` | HTTP status | Meaning |
| --- | --- | --- |
| `validation_failed` | 400 | Malformed input; `errors` maps field → messages |
| `unauthorized` | 401 | Missing/expired credentials |
| `forbidden` | 403 | Authenticated but lacks the required `Permission` |
| `not_found` | 404 | Resource does not exist or is outside the caller's tenant scope |
| `conflict` | 409 / 412 | Version/state conflict (duplicate key, `If-Match` mismatch, invalid state transition) |
| `rate_limited` | 429 | Rate limit exceeded (§8) — includes `Retry-After` header |
| `dependency_failure` | 502 / 503 | An upstream dependency (scanner, AI provider, SCM) failed |
| `internal_error` | 500 | Unhandled server fault; always includes `traceId` |

`Result<T>` (`{ ok: true; data: T } | { ok: false; error: ApiError }`) in the
same file is the in-process (non-HTTP) equivalent, used by application-layer
command/query handlers before they're serialized to a `ProblemDetails` at the
HTTP boundary.

## 8. Authentication, authorization headers, tenant scoping

- `Authorization: Bearer <access-token>` (JWT) on every request except
  `/auth/sign-in`, `/auth/sso/{provider}`, `/auth/password/reset-*`,
  `/auth/token/refresh`.
- `X-Tenant-Id` is **not** sent by the client — tenant is resolved from a
  claim inside the access token, matching the "derived from principal, never
  from path" rule in §2. `X-Workspace-Id` is sent when the caller has
  selected a workspace via `SwitchContextRequest` and is validated against
  the token's workspace membership claims server-side.
- Every write endpoint enforces the `Permission` listed in its table row via
  policy-based authorization (`[Authorize(Policy = "security:triage")]`-style
  ASP.NET Core policies keyed by the exact `Permission` string values in
  `packages/contracts/common/enums.ts`, so policy names and frontend
  `Permission` constants never drift). See `docs/11-permission-model.md`
  §11.3 for the role → permission matrix these policies are generated from.
- Approval/separation-of-duties endpoints (`.../decide`, `.../sign`,
  `.../approve`) additionally reject when `actorId` equals the original
  requester (`409 conflict`, `code: "conflict"`) — server-side enforcement of
  the maker-checker rule described in `docs/11-permission-model.md` §11.5.

## 9. Rate limiting

Fixed-window per-principal-per-route limiting, surfaced via standard headers
on every response: `X-RateLimit-Limit`, `X-RateLimit-Remaining`,
`X-RateLimit-Reset` (Unix seconds). Defaults: 300 req/min for read (`GET`)
endpoints, 60 req/min for write endpoints, 10 req/min for scan/execution
`start` endpoints (`POST .../scans`, `POST .../runs`, `POST /missions`) to
protect downstream orchestration capacity. Exceeding the limit returns `429`
with `Retry-After` and `ProblemDetails.code = "rate_limited"`.

## 10. Idempotency and bulk operations

- All `POST` endpoints that create a durable resource or start a long-running
  operation accept an optional `Idempotency-Key` header. Replaying the same
  key within 24 hours returns the original `201`/`202` response body verbatim
  instead of creating a duplicate — required for `POST /automation/runs`,
  `POST /security/scans`, `POST /missions`, `POST /release/reports/{id}/generate`.
- Bulk mutation endpoints take a body of `{ ids: ID[]; ...patch }` and return
  `204` on full success. Partial failure (some ids not found, some
  permission-denied at the row level for row-level ACL resources) returns
  `207 Multi-Status` with a body of `{ succeeded: ID[]; failed: { id: ID; error: ApiError }[] }`.
  Examples: `PATCH /security/vulnerabilities/bulk-status`,
  `PATCH /quality/issues/status`, `PATCH /ai/investigations/status`.
- All `PATCH`/`PUT`/`DELETE` endpoints are idempotent by construction (same
  request twice yields the same end state); `POST` endpoints are idempotent
  only when an `Idempotency-Key` is supplied, matching the "command" rows
  marked "no" in §3 without a key.

## 11. Long-running operations — 202 + job polling

Mirrors `JobService` (`src/services/core/jobs.ts`,
`docs/08-service-contracts.md` §3.3). Any endpoint that starts a scan, test
run, AI analysis, or report build returns `202 Accepted` with:

```
202 Accepted
Location: /api/v1/jobs/{jobId}
Retry-After: 2
```

```json
{ "jobId": "job-1a2b3c", "phase": "queued", "progress": 0, "href": "/api/v1/automation/runs/run-1a2b3c" }
```

Clients poll `GET /api/v1/jobs/{jobId}` (or subscribe to
`GET /api/v1/jobs/{jobId}/stream`, `text/event-stream`) until `phase` reaches
a terminal value. Phases mirror `JobPhase` exactly: `queued → initializing →
running → processing → ai-analysis → completed → report-ready`, or
`failed`/`cancelled`. `GET /api/v1/jobs/{jobId}` response:

```json
{
  "id": "job-1a2b3c",
  "kind": "security-scan",
  "label": "Full OWASP scan — checkout-service",
  "phase": "processing",
  "progress": 62,
  "startedAt": "2024-06-01T12:00:00Z",
  "updatedAt": "2024-06-01T12:01:04Z",
  "href": "/api/v1/security/scans/scan-1a2b3c",
  "logs": [{ "at": "2024-06-01T12:00:02Z", "phase": "initializing", "message": "Provisioning workers...", "level": "info" }]
}
```

`POST /api/v1/jobs/{jobId}/cancel` (`Permission.ExecutionCancel`) transitions
to `cancelled`; a job that errors transitions to `failed` with `error` set and
emits `job.failed` (§ event catalog reference below).

## 12. Export endpoints (`ExportFormat`)

Mirrors `ExportFormat` (`packages/contracts/common/enums.ts`: `csv`, `json`,
`pdf`, `xlsx`, `html`, `sarif`, `junit`). Every module's `.../export` endpoint
accepts `?format=<ExportFormat>` alongside the resource's normal `QueryParams`
filters and behaves one of two ways:

- **Synchronous** (small result sets): `200 OK`, `Content-Type` matched to
  format (`text/csv`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`,
  `application/pdf`, `application/sarif+json`, `application/xml` for `junit`),
  `Content-Disposition: attachment; filename="<resource>-<date>.<ext>"`.
- **Asynchronous** (large/report-generation): `202` + job (§11), with the
  completed job's `href` pointing at `GET /api/v1/{resource}/export/{jobId}/download`
  which streams the file and then expires the download URL after 24 hours.

`sarif` is reserved for security/quality findings exports (SARIF 2.1.0,
consumable by code-scanning tooling); `junit` is reserved for automation test
run exports (JUnit XML, consumable by CI dashboards).

## 13. Webhooks and callback endpoints

Managed through the shared `IntegrationService` contract
(`docs/08-service-contracts.md` §3.1): `POST /api/v1/webhooks` registers a
`Webhook { url, events: string[], secret }`. Outbound delivery:

- `POST <webhook.url>` with body `DomainEvent<TName, TPayload>` (identical
  envelope to `packages/contracts/common/messaging.ts`), header
  `X-Asap-Signature: sha256=<hmac>` (HMAC of the raw body using `webhook.secret`),
  header `X-Asap-Event: <event name>`, header `X-Asap-Delivery: <deliveryId>`.
- Receivers must return `2xx` within 10 seconds; non-2xx or timeout triggers
  exponential-backoff retry (5 attempts over ~1 hour) then moves the delivery
  to a dead-letter queue, inspectable via
  `GET /api/v1/webhooks/{id}/deliveries?status=failed`.
- `POST /api/v1/webhooks/{id}/deliveries/{deliveryId}/redeliver` manually
  replays a dead-lettered delivery (`Permission.IntegrationManage`).

Inbound callback endpoints (SCM push, CI completion, SSO IdP callback) live
under `/api/v1/integrations/{provider}/callback` and are authenticated by
provider-specific signature verification rather than the bearer-token scheme
in §8.

## 14. Representative OpenAPI 3.1 skeleton

```yaml
openapi: 3.1.0
info:
  title: AI Software Assurance Platform API
  version: 1.0.0
  description: >
    Backend contract for the AI Software Assurance Platform frontend.
    Mirrors packages/contracts (@asap/contracts 1.0.0).
servers:
  - url: https://api.asap.dev/api/v1
security:
  - bearerAuth: []
paths:
  /projects:
    get:
      operationId: listProjects
      tags: [Projects]
      security: [{ bearerAuth: [project:read] }]
      parameters:
        - $ref: '#/components/parameters/page'
        - $ref: '#/components/parameters/pageSize'
        - $ref: '#/components/parameters/search'
        - $ref: '#/components/parameters/sortBy'
        - $ref: '#/components/parameters/sortDir'
      responses:
        '200':
          description: Paginated project list.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedProject'
        '400':
          $ref: '#/components/responses/ProblemDetails'
    post:
      operationId: createProject
      tags: [Projects]
      security: [{ bearerAuth: [project:write] }]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/CreateProjectRequest' }
      responses:
        '201':
          description: Project created.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Project' }
        '409': { $ref: '#/components/responses/ProblemDetails' }
  /projects/{projectId}:
    parameters:
      - name: projectId
        in: path
        required: true
        schema: { type: string }
    get:
      operationId: getProject
      security: [{ bearerAuth: [project:read] }]
      responses:
        '200':
          description: Project.
          headers:
            ETag: { schema: { type: string } }
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Project' }
        '404': { $ref: '#/components/responses/ProblemDetails' }
    patch:
      operationId: updateProject
      security: [{ bearerAuth: [project:write] }]
      parameters:
        - name: If-Match
          in: header
          required: true
          schema: { type: string }
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/UpdateProjectRequest' }
      responses:
        '200':
          description: Updated project.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Project' }
        '412': { $ref: '#/components/responses/ProblemDetails' }
  /automation/runs:
    post:
      operationId: startTestRun
      tags: [Automation]
      security: [{ bearerAuth: [execution:run] }]
      parameters:
        - name: Idempotency-Key
          in: header
          required: false
          schema: { type: string }
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/RunRequest' }
      responses:
        '202':
          description: Run accepted; poll the job resource.
          headers:
            Location: { schema: { type: string } }
            Retry-After: { schema: { type: integer } }
          content:
            application/json:
              schema: { $ref: '#/components/schemas/JobAccepted' }
  /jobs/{jobId}:
    get:
      operationId: getJob
      tags: [Jobs]
      security: [{ bearerAuth: [] }]
      parameters:
        - name: jobId
          in: path
          required: true
          schema: { type: string }
      responses:
        '200':
          description: Job status.
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Job' }
        '404': { $ref: '#/components/responses/ProblemDetails' }
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  parameters:
    page: { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } }
    pageSize: { name: pageSize, in: query, schema: { type: integer, minimum: 1, maximum: 200, default: 25 } }
    search: { name: search, in: query, schema: { type: string } }
    sortBy: { name: sortBy, in: query, schema: { type: string } }
    sortDir: { name: sortDir, in: query, schema: { type: string, enum: [asc, desc] } }
  responses:
    ProblemDetails:
      description: RFC 7807 problem details.
      content:
        application/problem+json:
          schema: { $ref: '#/components/schemas/ProblemDetails' }
  schemas:
    ProblemDetails:
      type: object
      required: [type, title, status]
      properties:
        type: { type: string, format: uri }
        title: { type: string }
        status: { type: integer }
        detail: { type: string }
        instance: { type: string }
        code:
          type: string
          enum: [validation_failed, not_found, unauthorized, forbidden, conflict, rate_limited, internal_error, dependency_failure]
        errors:
          type: object
          additionalProperties: { type: array, items: { type: string } }
        traceId: { type: string }
    Project:
      type: object
      required: [id, name, provider, status]
      properties:
        id: { type: string }
        name: { type: string }
        provider: { type: string }
        status: { type: string }
    CreateProjectRequest:
      type: object
      required: [name, provider, repositoryUrl, defaultBranch, environment]
      properties:
        name: { type: string }
        provider: { type: string }
        repositoryUrl: { type: string, format: uri }
        defaultBranch: { type: string }
        environment: { type: string }
        tags: { type: array, items: { type: string } }
    UpdateProjectRequest:
      type: object
      properties:
        name: { type: string }
        tags: { type: array, items: { type: string } }
    PaginatedProject:
      type: object
      required: [items, page, pageSize, total]
      properties:
        items: { type: array, items: { $ref: '#/components/schemas/Project' } }
        page: { type: integer }
        pageSize: { type: integer }
        total: { type: integer }
    RunRequest:
      type: object
      required: [suiteId, trigger, environmentId]
      properties:
        suiteId: { type: string }
        trigger: { type: string, enum: [manual, schedule, git-push, pull-request, api] }
        environmentId: { type: string }
    JobAccepted:
      type: object
      required: [jobId, phase, progress]
      properties:
        jobId: { type: string }
        phase: { type: string, enum: [queued] }
        progress: { type: integer }
        href: { type: string }
    Job:
      type: object
      required: [id, kind, label, phase, progress, startedAt, updatedAt]
      properties:
        id: { type: string }
        kind: { type: string }
        label: { type: string }
        phase:
          type: string
          enum: [queued, initializing, running, processing, ai-analysis, completed, report-ready, failed, cancelled]
        progress: { type: integer, minimum: 0, maximum: 100 }
        startedAt: { type: string, format: date-time }
        updatedAt: { type: string, format: date-time }
        finishedAt: { type: string, format: date-time }
        href: { type: string }
        error: { type: string }
```
