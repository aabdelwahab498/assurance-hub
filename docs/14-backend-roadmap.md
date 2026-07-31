# 14. Backend Implementation Roadmap (ASP.NET Core)

This document is documentation only. It describes the target backend for the
frozen frontend at `src/`, how each existing frontend service maps onto it,
and the sequencing to cut the frontend over from in-memory adapters to a real
API. Nothing in `src/` is changed by this document.

## 14.1 Why ASP.NET Core

The frontend already documents this target in-line:

- `src/shared/services/contracts.ts`: "These describe the ASP.NET Core API
  surface the platform will consume."
- `src/services/http.ts`: "when the ASP.NET Core backend lands, swap the body
  of `request()` for a `fetch()` call — no UI change needed."
- `src/services/types.ts`: contracts "will be fulfilled by an ASP.NET Core API
  in a later volume."
- Seed data itself targets the .NET ecosystem (`src/services/dataset.ts` sample
  project: `framework: "ASP.NET Core 9"`).

ASP.NET Core (.NET 8/9 LTS) is chosen for: first-class background workers
(`IHostedService`/`BackgroundService`), mature EF Core migrations for
PostgreSQL/SQL Server, native OpenTelemetry, minimal APIs for thin
Contracts-aligned endpoints, and straightforward container/Kubernetes or Azure
App Service deployment matching the platform's enterprise buyer profile.

## 14.2 Target solution structure

One solution, one project family per bounded context, sharing common
building blocks. Bounded contexts mirror `packages/contracts/*` and
`src/services/*` module boundaries.

```
backend/
  Asap.sln
  src/
    BuildingBlocks/
      Asap.BuildingBlocks.Domain/          # base entity, aggregate root, value objects
      Asap.BuildingBlocks.Application/      # CQRS pipeline, validation, mapping abstractions
      Asap.BuildingBlocks.Infrastructure/    # EF Core base, outbox, tenancy middleware
      Asap.BuildingBlocks.Messaging/         # bus abstractions, event contracts
    Contracts/
      Asap.Contracts.Auth/                  # C# DTOs generated/mirrored from packages/contracts/auth
      Asap.Contracts.Workspace/
      Asap.Contracts.Project/
      Asap.Contracts.Mission/
      Asap.Contracts.Scan/
      Asap.Contracts.Finding/
      Asap.Contracts.Remediation/
      Asap.Contracts.Automation/
      Asap.Contracts.Security/
      Asap.Contracts.Quality/
      Asap.Contracts.Ai/
      Asap.Contracts.Seo/
      Asap.Contracts.Release/
      Asap.Contracts.Reports/
      Asap.Contracts.Notifications/
      Asap.Contracts.Search/
      Asap.Contracts.Team/
      Asap.Contracts.Settings/
    Modules/
      Identity/            # Auth bounded context
        Asap.Identity.Api
        Asap.Identity.Application
        Asap.Identity.Domain
        Asap.Identity.Infrastructure
      Workspace/            # Organization, workspace, project, team
        Asap.Workspace.Api / .Application / .Domain / .Infrastructure
      Security/             # Scans, assets, attack surface, vulnerabilities
        Asap.Security.Api / .Application / .Domain / .Infrastructure
      Quality/              # Code quality issues, hotspots, gates
        Asap.Quality.Api / .Application / .Domain / .Infrastructure
      Remediation/          # Findings, fix workspace, patches, verification
        Asap.Remediation.Api / .Application / .Domain / .Infrastructure
      AiSecurity/            # AI dashboards, investigations, threat models
        Asap.AiSecurity.Api / .Application / .Domain / .Infrastructure
      Automation/            # Test suites, cases, executions, schedules
        Asap.Automation.Api / .Application / .Domain / .Infrastructure
      Seo/
        Asap.Seo.Api / .Application / .Domain / .Infrastructure
      Release/               # Readiness, gates, approvals, certificates
        Asap.Release.Api / .Application / .Domain / .Infrastructure
      Reports/               # Catalogue, scheduled + generated reports
        Asap.Reports.Api / .Application / .Domain / .Infrastructure
      PlatformSettings/       # Org settings, API keys, audit log, plans
        Asap.PlatformSettings.Api / .Application / .Domain / .Infrastructure
      Search/
        Asap.Search.Api / .Application / .Infrastructure
      Notifications/
        Asap.Notifications.Api / .Application / .Domain / .Infrastructure
    Workers/
      Asap.Workers.Scan/            # Security/quality/SEO scan execution
      Asap.Workers.Automation/       # Test execution orchestration
      Asap.Workers.Ai/               # LLM-backed analysis, root cause, recommendations
      Asap.Workers.Reports/          # Report rendering (PDF/CSV/XLSX)
      Asap.Workers.Notifications/    # Fan-out, digesting, webhook delivery
    Gateway/
      Asap.Gateway.Api/              # BFF: composes module APIs behind one origin for the SPA
  tests/
    Asap.<Module>.UnitTests/
    Asap.<Module>.IntegrationTests/
    Asap.Contracts.Tests/            # verifies Contracts assemblies match packages/contracts/*
```

Each `Api` project is a thin minimal-API host exposing versioned endpoints
(`/api/v1/...`), depends only on its own `Application` project, and is
independently deployable. `Domain` has no framework dependencies.
`Infrastructure` implements repositories, EF Core `DbContext`, and outbound
adapters (message bus, blob storage, external scanners). The `Gateway` is the
single origin the frontend's `API_BASE` (`src/services/http.ts`) points at in
production, so the SPA never needs per-module base URLs or CORS fan-out.

## 14.3 Frontend service to backend module mapping

Every row below is a real file under `src/services/*` or `src/shared/services`
today. "Bounded context" is the owning backend module; "Backend service"
names the primary Application-layer service/handlers.

| Frontend module (`src/services/*`) | Representative exports | Bounded context | Backend module |
|---|---|---|---|
| `authService.ts` | `authService` | Identity & Access | `Asap.Identity` |
| `projectService.ts` | `projectService` | Workspace | `Asap.Workspace` |
| `dashboardService.ts` | `dashboardService` | Workspace (aggregated read model) | `Asap.Workspace` |
| `home/index.ts` | `homeService` | Workspace (Copilot Home aggregation) | `Asap.Workspace` (composed via Gateway) |
| `security/index.ts` | `securityDashboardService`, `assetService`, `attackSurfaceService`, `scanService`, `webSecurityService`, `apiSecurityService`, `authenticationSecurityService`, `authorizationSecurityService`, `networkSecurityService` | Application Security | `Asap.Security` |
| `quality/index.ts` | `qualityDashboardService`, `qualityIssueService`, `qualityHotspotService`, `codeQualityGateService` | Code Quality | `Asap.Quality` |
| `remediation/index.ts` | `remediationDashboardService`, `findingExplorerService`, `remediationRootCauseService`, `aiExplanationService`, `sourceExplorerService`, `diffViewerService`, `fixWorkspaceService`, `patchGeneratorService`, `remediationVerificationService`, `regressionService` | Remediation / Fix Center | `Asap.Remediation` |
| `ai-security/index.ts` | `aiDashboardService`, `investigationService`, `aiFindingService`, `rootCauseService`, `threatModelService`, `attackChainService`, `aiRecommendationService`, `aiRemediationService`, `riskMatrixService`, `developerAssistantService` | AI Security Analysis | `Asap.AiSecurity` |
| `automation/index.ts` | `automationDashboardService`, `testSuiteService`, `testCaseService`, `executionService`, `scheduleService` | Test Automation | `Asap.Automation` |
| `seo/index.ts` | `seoDashboardService`, `seoAuditService`, `technicalSeoService`, `contentIntelligenceService`, `aiSeoAdvisorService`, `schemaService`, `performanceService`, `accessibilityService`, `searchVisibilityService`, `seoIssueService` | SEO & Web Vitals | `Asap.Seo` |
| `release/index.ts` | `releaseDashboardService`, `assessmentService`, `readinessScoreService`, `qualityGateService`, `pipelineService`, `approvalService`, `businessValidationService`, `accessibilityService`, `seoService` (criteria adapters), `performanceService` | Release Readiness | `Asap.Release` |
| `reports/index.ts` | `reportCatalogueService`, `scheduledReportService`, `generatedReportService` | Reporting | `Asap.Reports` |
| `platform-settings/index.ts` | `organizationService`, `preferencesService`, `notificationSettingsService`, `integrationSettingsService`, `apiKeyService`, `auditLogService`, `securitySettingsService`, `subscriptionService`, `usageQuotaService`, `featureFlagService` | Platform Settings | `Asap.PlatformSettings` |
| `team/index.ts` | `teamMemberService`, `teamGroupService`, `invitationService`, `permissionMatrixService` | Identity & Access (org membership) | `Asap.Identity` |
| `search/index.ts` | `globalSearchService` | Search | `Asap.Search` (search index projection, fed by all modules) |
| `core/notifications.ts`, `core/jobs.ts` | `notificationService` (via registry), `JobService` | Notifications / Jobs Orchestration | `Asap.Notifications`, `Asap.Workers.*` |
| `src/shared/services/contracts.ts` (activity, audit, filters, sorting, pagination, export, upload, download, attachments, artifacts, tags, labels, history) | cross-cutting `SharedServiceMap` interfaces | Platform cross-cutting | Implemented as shared library endpoints inside each owning module, exposed uniformly through the Gateway (e.g. `/api/v1/{entity}/activity`) |

`src/services/core/index.ts` (`bootstrapPlatformServices`) is the frontend
composition root; it becomes the single place where HTTP adapters are
registered once the API exists (see 14.7).

The `packages/contracts/*` folders (`auth`, `workspace`, `project`, `mission`,
`scan`, `finding`, `remediation`, `automation`, `security`, `quality`, `ai`,
`seo`, `release`, `reports`, `notifications`, `search`, `team`, `settings`,
`common`) are the framework-free source of truth for request/response shapes.
Each maps 1:1 to an `Asap.Contracts.<Context>` C# project; the backend does
not invent new shapes — it implements the shapes already defined there.

## 14.4 Persistence plan

PostgreSQL is the default target (JSONB for flexible findings payloads,
native array/range types, strong migrations story via EF Core + Npgsql); SQL
Server is a supported alternative for customers standardizing on Microsoft
data platforms. Both use the same EF Core model, so provider choice is a
connection-string and provider-package decision per environment, not a code
fork.

### Multi-tenant isolation

Every table that is not a global reference table carries a `tenant_id`
(`uuid`) column. Isolation is enforced in two layers:

1. **Application layer**: every `DbContext` has a required `ITenantContext`
   injected per request from the authenticated principal's tenant claim; a
   global EF Core query filter (`HasQueryFilter(e => e.TenantId == _tenant.Id)`)
   is applied to every tenant-scoped entity, so a missing `WHERE` clause is
   structurally impossible.
2. **Database layer**: PostgreSQL Row-Level Security (RLS) policies on every
   tenant table (`USING (tenant_id = current_setting('app.tenant_id')::uuid)`),
   with `app.tenant_id` set via `SET LOCAL` at the start of each request's
   transaction. RLS is the defense-in-depth backstop if an application-layer
   filter is ever bypassed (e.g. raw SQL, a worker running out of request
   scope).

### Aggregate-per-schema outline

| Aggregate | Owning module | Core tables (indicative) |
|---|---|---|
| Tenant, User, Role, Membership | Identity | `tenants`, `users`, `roles`, `role_permissions`, `memberships`, `invitations` |
| Organization, Workspace, Project | Workspace | `organizations`, `workspaces`, `projects`, `project_members`, `project_integrations` |
| Scan, Asset, AttackSurfaceItem, Vulnerability | Security | `scans`, `assets`, `attack_surface_items`, `vulnerabilities`, `vulnerability_history` |
| QualityIssue, Hotspot, QualityGate | Quality | `quality_issues`, `hotspots`, `quality_gates`, `quality_gate_runs` |
| Finding, FixAttempt, Patch, VerificationRun | Remediation | `findings`, `fix_workspaces`, `patches`, `verification_runs`, `regressions` |
| Investigation, ThreatModel, AttackChain, Recommendation | AI Security | `investigations`, `threat_models`, `attack_chains`, `ai_recommendations`, `ai_findings` |
| TestSuite, TestCase, Execution, Schedule | Automation | `test_suites`, `test_cases`, `executions`, `execution_steps`, `schedules` |
| SeoAudit, TechnicalIssue, SchemaEntry | SEO | `seo_audits`, `seo_issues`, `schema_entries`, `search_visibility_snapshots` |
| Assessment, ReadinessScore, Gate, Approval | Release | `assessments`, `readiness_scores`, `gates`, `approvals`, `release_certificates` |
| ReportDefinition, ScheduledReport, GeneratedReport | Reports | `report_definitions`, `scheduled_reports`, `generated_reports` |
| OrgSettings, ApiKey, AuditLogEntry, Subscription | Platform Settings | `org_settings`, `api_keys`, `audit_log`, `subscriptions`, `usage_quotas`, `feature_flags` |
| Job, JobLogEntry | Jobs Orchestration (cross-cutting) | `jobs`, `job_log_entries` (append-only) |
| Notification, NotificationPreference | Notifications | `notifications`, `notification_preferences` |

Cross-context references (e.g. a `Finding` referencing a `Project`) are stored
as opaque foreign IDs, never cross-schema joins, to preserve module autonomy;
reads that need composition go through the Gateway or a materialized search
index (`Asap.Search`), not through direct database joins across modules.

Every aggregate table also carries: `id (uuid, pk)`, `tenant_id (uuid)`,
`created_at`, `updated_at`, `created_by`, `row_version` (optimistic
concurrency), matching the `ISODateString`/`ID` primitive shapes already used
throughout `src/shared/types` and `packages/contracts/common/primitives.ts`.

## 14.5 Background processing

The frontend already models long-running work as a first-class concept in
`src/services/core/jobs.ts` (`JobPhase`: queued → initializing → running →
processing → ai-analysis → completed → report-ready, or failed/cancelled).
The backend mirrors this exactly so the UI's job polling/streaming contract
does not change at cutover.

- **Scan workers** (`Asap.Workers.Scan`): consume `ScanRequested` events,
  orchestrate SAST/DAST/dependency/asset-discovery/SEO-crawl providers,
  write `vulnerabilities`/`seo_issues` rows, emit `JobPhase` transitions.
- **AI workers** (`Asap.Workers.Ai`): consume `Completed`-phase scan/finding
  events, run LLM-backed root-cause analysis, threat modeling, and
  recommendation generation (`investigations`, `ai_recommendations`), then
  emit `ai-analysis` → `completed` transitions.
- **Automation workers** (`Asap.Workers.Automation`): execute test suites
  against configured browsers/devices/environments, stream step-level
  progress as `JobLogEntry` rows.
- **Report workers** (`Asap.Workers.Reports`): render PDF/CSV/XLSX for
  `generated_reports`, transitioning jobs into `report-ready`.
- **Notification workers** (`Asap.Workers.Notifications`): fan out
  `Notification` rows to in-app, email, and webhook channels based on
  `NotificationPreference`.

All workers are `BackgroundService` hosts reading from durable queues (never
in-process timers), so they scale independently from the API and survive API
restarts. Job state (`jobs`, `job_log_entries`) is the durable source of truth
the API's `GET /api/v1/jobs/{id}` and SSE stream read from — matching
`JobService.subscribeToJob` in `use-jobs.ts` today.

## 14.6 Messaging infrastructure

- **Transport**: RabbitMQ (or Azure Service Bus in Azure-hosted deployments)
  behind a thin `Asap.BuildingBlocks.Messaging` abstraction
  (`IEventPublisher`/`IEventHandler<T>`), so the transport is swappable
  without touching module code.
- **Pattern**: transactional outbox per module (`outbox_messages` table
  written in the same DB transaction as the domain change, relayed by a
  polling publisher) to guarantee at-least-once delivery without distributed
  transactions.
- **Event contracts**: versioned integration events colocated with each
  `Asap.Contracts.<Context>` project (e.g. `ScanCompletedIntegrationEvent`),
  mirroring the `events.ts` files already present per bounded context in
  `packages/contracts/*` (e.g. `packages/contracts/auth/events.ts`).
  Consumers must tolerate additive new fields (see contract change policy in
  `docs/17-release-process.md`).
- **SSE/streaming to the frontend**: the Gateway exposes
  `GET /api/v1/jobs/stream` (Server-Sent Events) and
  `GET /api/v1/notifications/stream`, fed by the same message bus via a
  lightweight fan-out subscriber, replacing the client-side `setTimeout`
  simulation in `src/services/http.ts` without changing the subscriber
  contract in `JobService.subscribe`/`NotificationService.subscribe`.

## 14.7 Authentication & identity

- **Protocol**: OAuth 2.1 / OIDC via an external IdP (Microsoft Entra ID,
  Auth0, or Keycloak for self-hosted) fronted by `Asap.Identity`, which issues
  short-lived JWT access tokens (tenant ID, user ID, role, permissions claims)
  and rotates refresh tokens via secure httpOnly cookies.
  `src/services/authService.ts`'s `Credentials`/session shape becomes the
  contract the Gateway's `/api/v1/auth/*` endpoints fulfill.
- **Authorization**: claims map directly onto the frontend's existing
  `Permission`/`UserRole`/`ROLE_PERMISSIONS` model in
  `src/shared/constants/index.ts` and `src/shared/contexts/platform-context.tsx`,
  so `ActionButton` and route guards continue to gate on the same permission
  strings the backend now issues as JWT claims — no RBAC redesign, only a
  source-of-truth move from a static map to an IdP-backed claim.
  See ADR-0009 in `docs/19-decision-log.md`.
- **Service-to-service**: mTLS or signed service tokens between modules and
  workers inside the cluster; the SPA never talks to modules directly, only
  to the Gateway.
- **Multi-tenant login**: tenant resolved at login (subdomain or org picker),
  embedded as a mandatory claim consumed by the EF Core query filter and RLS
  session variable described in 14.4.

## 14.8 Migration sequencing

Phased delivery, each phase independently shippable and reversible via the
flag mechanism in 14.9.

### Phase 0 — Foundations (infrastructure, no user-facing change)
- Stand up `Asap.sln` skeleton, CI, base images, Postgres + RLS baseline,
  IdP integration, Gateway shell proxying nothing yet.
- Exit criteria: Gateway health check green in staging; `Asap.Contracts.*`
  projects compile and are verified against `packages/contracts/*` via
  `Asap.Contracts.Tests` (see `docs/16-testing-strategy.md`).

### Phase 1 — Identity & Workspace
- Implement `Asap.Identity` (auth, users, roles) and `Asap.Workspace`
  (organizations, workspaces, projects, teams).
- Cut over `authService`, `projectService`, `team/index.ts` behind the flag.
- Exit criteria: login, project CRUD, and team management pass the existing
  Playwright journeys (`docs/16-testing-strategy.md`) against the real API in
  staging; in-memory fallback still available.

### Phase 2 — Security & Quality
- Implement `Asap.Security`, `Asap.Quality`, scan workers.
- Cut over `security/index.ts`, `quality/index.ts`.
- Exit criteria: a real scan produces vulnerabilities/quality issues visible
  in the UI end to end; job phases observed match `JOB_PHASE_SEQUENCE`.

### Phase 3 — Remediation & AI Security
- Implement `Asap.Remediation`, `Asap.AiSecurity`, AI workers.
- Cut over `remediation/index.ts`, `ai-security/index.ts`.
- Exit criteria: fix workspace round-trip (finding → patch → verification)
  works against real data; AI recommendation latency within budget
  (`docs/15-deployment.md` observability SLOs).

### Phase 4 — Automation & SEO
- Implement `Asap.Automation`, `Asap.Seo`, automation/report workers.
- Cut over `automation/index.ts`, `seo/index.ts`.
- Exit criteria: scheduled execution runs unattended and reports generate
  successfully.

### Phase 5 — Release, Reports, Platform Settings, Notifications, Search
- Implement remaining modules; wire the Release Readiness Center to real
  gate/approval data sourced from prior phases.
- Cut over `release/index.ts`, `reports/index.ts`, `platform-settings/index.ts`,
  `core/notifications.ts`, `search/index.ts`.
- Exit criteria: Release Readiness Center reflects live gate status from all
  modules; `bootstrapPlatformServices()` registers only HTTP adapters; the
  in-memory dataset path is fully unreachable in production builds.

### Phase 6 — Decommission in-memory layer
- Remove the `USE_HTTP_ADAPTERS` flag default (HTTP becomes the only path),
  delete dataset generators from the production bundle (kept only for test
  fixtures per `docs/16-testing-strategy.md`).
- Exit criteria: `src/services/*/dataset.ts` is imported only from test
  setup, never from a production adapter.

## 14.9 Frontend cutover plan

The seam already exists and requires no UI rewrite:

1. Each module's `src/services/<module>/index.ts` currently exports
   in-memory implementations built directly against `dataset.ts`. Add a
   sibling `src/services/<module>/http.ts` (new file, additive) implementing
   the same exported interface using `request()` from `src/services/http.ts`
   pointed at `API_BASE`.
2. `src/services/http.ts`'s `request()` body changes once, globally, from the
   `setTimeout` simulator to `fetch(`${API_BASE}${path}`)` with standard
   error mapping into `ServiceError`. This is the single choke point; no
   feature code calls `fetch` directly.
2a. Cross-cutting contracts in `src/shared/services/contracts.ts` (activity,
    notifications, search, filters, export, uploads, attachments, tags,
    labels, history) get their HTTP adapters registered the same way through
    `src/shared/services/registry.ts`.
3. `bootstrapPlatformServices()` in `src/services/core/index.ts` becomes the
   single place that decides, per module and per environment, whether to call
   `registerServices({ ...inMemoryAdapters })` or
   `registerServices({ ...httpAdapters })`, driven by a build-time or
   runtime flag (e.g. `VITE_USE_HTTP_<MODULE>=true`), enabling module-by-module
   rollout matching the phases in 14.8.
4. Because every feature component already resolves services through
   `getService(...)` (never importing a concrete adapter), flipping the flag
   for one module changes zero component code. This is the architectural
   payoff of ADR-0002 in `docs/19-decision-log.md`.
5. Rollback for any phase is instantaneous: flip the module's flag back to
   the in-memory adapter; no deploy of frontend code is required if the flag
   is runtime-configurable (e.g. served via `/api/config`).
6. Once all modules are on HTTP adapters in production for a full release
   cycle with no rollback, delete the in-memory adapter code paths in the
   same PR that removes the flag (Phase 6), keeping `dataset.ts` only as test
   fixtures.
