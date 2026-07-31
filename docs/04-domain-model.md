# 04 — Domain Model

This document is the Phase 2 deliverable: the canonical domain model behind the
AI Software Assurance Platform. It reconciles three artifacts that must stay
consistent:

1. **`src/shared/types/domain.ts`** — the canonical, currently-shipping frontend
   domain types (`Workspace`, `Project`, `Execution`, `Finding`, `Patch`,
   `Report`, ...), consumed directly by `src/features/*` through
   `src/services/*`.
2. **`src/services/<module>/types.ts`** — module-local elaborations of the same
   concepts for Automation, Security, Remediation (AI Fix Center), Release,
   Reports, AI Security, Quality, SEO, Team and Platform Settings. These are
   richer, UI-shaped supersets of the canonical types (for example
   `src/services/security/types.ts` defines `SecurityScan`, and
   `src/services/remediation/types.ts` defines `RemediationFinding`,
   `FixProposal`, `VerificationRun`).
3. **`packages/contracts/*`** — the emerging shared-kernel package that
   generalizes the frontend-only concepts into backend-ready aggregates
   (`Tenant`, `Workspace`, `Project`, `Mission`, `Scan`, `Finding`,
   `Remediation`, `Security`, `Quality`, `AI`), each split into
   `models.ts` / `enums.ts` / `dtos.ts` / `commands.ts` / `queries.ts` /
   `events.ts` / `services.ts`. `packages/contracts/common/*` holds the shared
   primitives (`ID`, `AuditableEntity`, `Paginated`, `DomainEvent`, `ApiError`).

Where the three disagree (naming, cardinality), this document uses
`packages/contracts` as the source of truth for the target model and calls out
the frontend type that currently plays the same role, since that is what an
engineer reading `src/services/*/types.ts` will actually find today. As of this
writing, `packages/contracts` has fully modeled `common`, `auth`, `workspace`,
`project`, `mission`, `quality`, `security`, and `ai`; the `scan`, `seo`
directories contain only `enums.ts` scaffolding, and `finding`, `remediation`,
`automation`, `release`, `reports`, `notifications`, `search`, `team`,
`settings` directories are reserved (empty) pending a later contracts phase.
Where a contracts module does not yet exist, this document derives the
aggregate directly from `src/shared/types/domain.ts` and the relevant
`src/services/<module>/types.ts`.

## 1. Core flow, end to end

```mermaid
graph LR
    WS[Workspace] --> PR[Project]
    PR --> MI[Mission]
    MI --> SC[Scan]
    SC --> FI[Finding]
    FI --> FX[Fix]
    FX --> VE[Verification]
    VE --> RE[Release]
    RE --> RP[Report]
    FI -. also feeds .-> RP
    SC -. also feeds .-> RP

    subgraph "Orchestration"
        MI
    end
    subgraph "Detection"
        SC
        FI
    end
    subgraph "Remediation"
        FX
        VE
    end
    subgraph "Governance"
        RE
        RP
    end
```

`Mission` (`packages/contracts/mission/models.ts`) is the cross-cutting
orchestrator: it is what `src/services/home` drives from the Home/Copilot
surface (`src/features/home`) — a `Mission` carries `scanIds`, `findingIds`
and `remediationIds` and walks a `MissionStage[]` state machine that fans out
into the Automation, Security, SEO, Remediation and Release modules. Each of
those modules owns its slice of the pipeline as its own aggregate
(`SecurityScan` in `src/services/security/types.ts`, `RemediationFinding` /
`FixProposal` / `VerificationRun` in `src/services/remediation/types.ts`,
`ReleaseAssessment` in `src/services/release/types.ts`, `ReportDefinition` in
`src/services/reports/types.ts`).

## 2. Entity-relationship diagram

```mermaid
erDiagram
    TENANT ||--o{ WORKSPACE : owns
    WORKSPACE ||--o{ PROJECT : contains
    WORKSPACE ||--o{ WORKSPACE_MEMBER : has
    PROJECT ||--o{ ENVIRONMENT : deploys_to
    PROJECT ||--o{ MISSION : runs
    PROJECT ||--o{ SCAN : is_target_of
    MISSION ||--o{ SCAN : orchestrates
    MISSION ||--o{ FINDING : aggregates
    MISSION ||--o{ REMEDIATION : aggregates
    SCAN ||--o{ FINDING : produces
    SCAN ||--o{ SCAN_ARTIFACT : produces
    FINDING ||--o| FIX_PROPOSAL : proposes
    FIX_PROPOSAL ||--o{ FIX_OPTION : offers
    FIX_PROPOSAL ||--o| PATCH : materializes
    PATCH ||--o{ VERIFICATION_RUN : verified_by
    FINDING ||--o{ VERIFICATION_RUN : verified_by
    PROJECT ||--o{ RELEASE_ASSESSMENT : evaluated_by
    RELEASE_ASSESSMENT ||--o{ QUALITY_GATE : gated_by
    RELEASE_ASSESSMENT ||--o{ PIPELINE_STAGE : executes
    RELEASE_ASSESSMENT ||--o{ APPROVAL_RECORD : requires
    RELEASE_ASSESSMENT ||--o{ RELEASE_EVIDENCE : attaches
    PROJECT ||--o{ REPORT : produces
    RELEASE_ASSESSMENT ||--o{ REPORT : produces
    FINDING ||--o{ REPORT : summarized_in

    TENANT {
        ID id
        string name
        string plan
    }
    WORKSPACE {
        ID id
        ID tenantId
        string name
        string slug
    }
    PROJECT {
        ID id
        ID tenantId
        ID workspaceId
        string name
        string key
        string status
    }
    MISSION {
        ID id
        ID tenantId
        ID workspaceId
        ID projectId
        string status
        number progress
    }
    SCAN {
        ID id
        ID tenantId
        ID projectId
        string kind
        string status
    }
    FINDING {
        ID id
        ID projectId
        ID ruleId
        string severity
        string status
    }
    FIX_PROPOSAL {
        ID id
        ID findingId
        string status
        string approval
    }
    PATCH {
        ID id
        ID findingId
        string approvalStatus
        string authoredBy
    }
    VERIFICATION_RUN {
        ID id
        ID findingId
        string outcome
    }
    RELEASE_ASSESSMENT {
        ID id
        ID projectId
        string status
        number readinessScore
    }
    REPORT {
        ID id
        ID projectId
        string type
        string status
    }
```

## 3. Cross-cutting rules

### 3.1 Multi-tenant ownership

`packages/contracts/workspace/models.ts` establishes `Tenant` as the top-level
isolation boundary; `Workspace` carries `tenantId: ID` and is the unit every
other aggregate is scoped beneath. `packages/contracts/project/models.ts`
confirms the rule explicitly on `Project` (`tenantId: ID; workspaceId: ID`,
commented "Always scoped to a workspace (tenant isolation via workspace)"),
and `packages/contracts/mission/models.ts` repeats it on `Mission`
(`tenantId: ID; workspaceId: ID; projectId?: ID`). The convention carried
forward to every other aggregate root in this document is:

- every aggregate root has `tenantId` (directly, or transitively through the
  `workspaceId`/`projectId` it is scoped beneath),
- every aggregate root has (or resolves to) exactly one `workspaceId`,
- `packages/contracts/common/messaging.ts`'s `DomainEvent<TName, TPayload>`
  envelope mirrors this at the event layer: every event carries `tenantId` and
  an optional `workspaceId`.

The shipping frontend types in `src/shared/types/domain.ts` are one step
behind this: `Workspace` there has `organizationId: ID` (not yet renamed
`tenantId`), and `Project` has `workspaceId` but no explicit `tenantId` field
(tenant scoping is implicit through the workspace). `packages/contracts`
represents the target shape once the backend is built; this document treats
`Organization`/`organizationId` (frontend) and `Tenant`/`tenantId`
(contracts) as the same concept at different maturity levels.

### 3.2 Cross-aggregate references are by ID only

No aggregate embeds another aggregate's full object graph. `Project`
(`src/shared/types/domain.ts`) holds `workspaceId: ID`, `repositoryId?: ID`,
`environmentIds: ID[]` — never inline `Workspace` or `Environment` objects.
`Finding` holds `projectId: ID` and `ruleId: ID`. `Patch` holds `findingId: ID`
and `recommendationId?: ID`. `Mission` (`packages/contracts/mission/models.ts`)
holds `scanIds: ID[]`, `findingIds: ID[]`, `remediationIds: ID[]`. This is
enforced structurally, not by a runtime validator: every relationship field in
every `types.ts`/`models.ts` file in the codebase is typed `ID` or `ID[]`, and
list/detail reads are re-joined by the querying feature's `queries.ts` (for
example `src/features/remediation/queries.ts` fetching a `RemediationFinding`
and separately fetching its `FixProposal` by `findingId`). No `types.ts` file
in `src/services/**` or `packages/contracts/**` declares a field typed as a
nested aggregate object.

### 3.3 Soft delete and retention

The domain model does not currently model logical/soft delete as a first-class
field (no `deletedAt` appears anywhere in `src/shared/types/domain.ts` or
`src/services/*/types.ts`). Lifecycle removal is instead expressed per
aggregate as a terminal status value: `Project.status` includes `"archived"`
(`src/shared/types/domain.ts`), `TestSuite.status` includes `"archived"` and
`"deprecated"`, `Integration` exposes `connected: false` rather than deletion.
Retention is explicit where storage cost matters: `Artifact.retentionDays`
(`src/shared/types/domain.ts`) governs execution/scan artifacts, and
`packages/contracts/workspace/models.ts`'s `WorkspaceQuotas.storageGb` /
`WorkspaceSettings.dataRetentionDays` govern workspace-level retention policy.
The documented target for the ASP.NET Core backend (`docs/05-system-architecture.md`)
is a standard `deletedAt: ISODateString | null` column plus a background purge
worker honoring `dataRetentionDays`; this is a **documentation-only**
recommendation, since no source file currently implements it.

### 3.4 Aggregate-to-service-to-contract map

| Aggregate | Frontend canonical type | Frontend service | `packages/contracts` module |
|---|---|---|---|
| Tenant / Organization | `Organization` (`src/shared/types/domain.ts`) | — (no dedicated service; consumed via `authService`) | `packages/contracts/workspace/models.ts` (`Tenant`) |
| Workspace | `Workspace` (`src/shared/types/domain.ts`) | `src/services/home` (`WorkspaceSnapshot`) | `packages/contracts/workspace/models.ts` (`Workspace`) |
| Project | `Project` (`src/shared/types/domain.ts`) | `src/services/projectService.ts` | `packages/contracts/project/models.ts` (`Project`) |
| Mission | *(none — Home/Copilot orchestration state)* | `src/services/home/types.ts`, `src/services/home/actions.ts` | `packages/contracts/mission/models.ts` (`Mission`, `MissionStage`) |
| Scan (security) | `Execution` is the closest canonical analog | `src/services/security/types.ts` (`SecurityScan`) | `packages/contracts/scan/enums.ts` (enums only; `models.ts` reserved) |
| Scan (SEO) | — | `src/services/seo/types.ts` | `packages/contracts/seo/enums.ts` (enums only) |
| Execution (automation) | `Execution` (`src/shared/types/domain.ts`) | `src/services/automation/types.ts` | `packages/contracts/automation/` (reserved) |
| Finding | `Finding` (`src/shared/types/domain.ts`) | `src/services/security/types.ts`, `src/services/remediation/types.ts` (`RemediationFinding`) | `packages/contracts/finding/` (reserved) |
| Fix / Patch | `Patch`, `Recommendation` (`src/shared/types/domain.ts`) | `src/services/remediation/types.ts` (`FixProposal`, `FixOption`, `PatchBundle`) | `packages/contracts/remediation/` (reserved) |
| Verification | — | `src/services/remediation/types.ts` (`VerificationRun`, `VerificationStep`) | `packages/contracts/remediation/` (reserved) |
| Release | — | `src/services/release/types.ts` (`ReleaseAssessment`, `QualityGate`, `PipelineStage`, `ApprovalRecord`) | `packages/contracts/release/` (reserved) |
| Report | `Report` (`src/shared/types/domain.ts`) | `src/services/reports/types.ts` (`ReportDefinition`, `ScheduledReport`) | `packages/contracts/reports/` (reserved) |
| Security posture (assets, surface, compliance) | — | `src/services/security/types.ts` (`SecurityAsset`, `SurfaceEntry`) | `packages/contracts/security/models.ts` (`SecurityAsset`, `SurfaceEntry`) |
| Code quality | — | `src/services/quality/types.ts` (`QualityIssue`, `QualityHotspot`, `QualityGateRule`) | `packages/contracts/quality/models.ts` |
| AI (root cause, explanations, copilot) | — | `src/services/ai-security/types.ts` | `packages/contracts/ai/models.ts` |
| Auth / identity | `User` (`src/shared/types/domain.ts`) | `src/services/authService.ts` | `packages/contracts/auth/models.ts` |
| Cross-cutting collaboration (notifications, search, audit, tags, comments) | `Notification`, `Activity`, `AuditLog`, `Comment`, `Tag`, `Label` (`src/shared/types/domain.ts`) | `src/shared/services/contracts.ts` (`SharedServiceMap`) | `packages/contracts/notifications/`, `packages/contracts/search/` (reserved) |

## 4. Aggregate: Workspace

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Aggregate identity (`AuditableEntity`). |
| `organizationId` / `tenantId` | `ID` | yes | Owning tenant. `organizationId` in `src/shared/types/domain.ts`; `tenantId` in `packages/contracts/workspace/models.ts`. |
| `name` | `string` | yes | Display name. |
| `slug` | `string` | yes | URL-safe unique identifier within the tenant. |
| `description` | `string` | no | Optional free text. |
| `projectIds` | `ID[]` | yes | Owned `Project` aggregates, by reference. |
| `settings` | `WorkspaceSettings` | yes (contracts only) | `defaultEnvironmentId`, `allowGuestAccess`, `requireMfa`, `dataRetentionDays`, `timezone` — value object, `packages/contracts/workspace/models.ts`. |
| `quotas` | `WorkspaceQuotas` | yes (contracts only) | `maxProjects`, `maxMembers`, `maxScansPerMonth`, `storageGb`, `usedStorageGb` — value object. |
| `createdAt` / `updatedAt` | `ISODateString` | yes | From `AuditableEntity`. |

### Invariants

- A `Workspace` belongs to exactly one tenant for its entire lifetime; it is
  never re-parented to a different `organizationId`/`tenantId`.
- `projectIds` is the only place `Project` membership is recorded; a `Project`
  never lists more than one `workspaceId`.
- `quotas.usedStorageGb` and future scan-count usage must never be mutated
  directly by feature code — only by the artifact/scan write paths that
  produce the consumed resource (documentation-level rule; no runtime
  enforcement exists yet in `src/services/**`).

### Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Provisioning
    Provisioning --> Active: first project created
    Active --> Suspended: billing/compliance hold
    Suspended --> Active: hold cleared
    Active --> Archived: workspace closed
    Archived --> [*]
```

### Owned entities and value objects

- `WorkspaceMember` (entity, `packages/contracts/workspace/models.ts`) —
  `userId`, `role: UserRole`, `status: WorkspaceMemberStatus`.
- `WorkspaceInvitation` (entity) — pending membership grant, `expiresAt`,
  `status: "pending" | "accepted" | "revoked" | "expired"`.
- `WorkspaceSettings`, `WorkspaceQuotas` (value objects, immutable except by
  whole-object replacement).

### Domain events

`packages/contracts/mission` and `security` modules define events for their
own aggregates; a dedicated `workspace/events.ts` is reserved but not yet
populated. Documented target events (naming follows the `DomainEvent<TName,
TPayload>` convention in `packages/contracts/common/messaging.ts`):
`workspace.created`, `workspace.memberInvited`, `workspace.memberJoined`,
`workspace.quotaExceeded`, `workspace.archived`.

## 5. Aggregate: Project

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `tenantId` | `ID` | yes (contracts) | `packages/contracts/project/models.ts`. |
| `workspaceId` | `ID` | yes | Owning workspace. |
| `name`, `key` | `string` | yes | Display name and short code. |
| `description` | `string` | yes | Summary text. |
| `repositoryId` | `ID` | no | Linked `Repository` entity. |
| `environmentIds` | `ID[]` | yes | Owned `Environment` references. |
| `platform` | `PlatformType` | yes | `web \| api \| mobile \| desktop \| service` (`src/shared/enums`). |
| `tags` | `string[]` | yes | Free-form labels. |
| `ownerId` | `ID` | no | Accountable user. |
| `qualityScore`, `securityScore`, `coverage` | `number` | yes | Rolled-up metrics, recomputed by scan/execution completion, never hand-edited. |
| `riskLevel` | `RiskLevel` | yes | Derived aggregate risk. |
| `openFindings` | `Record<Severity, number>` | yes | Denormalized count, kept in sync by `Finding` lifecycle transitions. |
| `status` | `"active" \| "archived" \| "scanning"` | yes | See lifecycle below. |

### Invariants

- `workspaceId` is immutable after creation (a project cannot move between
  workspaces).
- `openFindings` must always equal the count of `Finding` records with
  `projectId = this.id` and a non-terminal `status`; feature code must update
  it only as a side effect of a `Finding` status transition, never
  independently.
- `status = "scanning"` may only be set by an in-flight `Mission` or `Scan`
  targeting this project, and must revert to `"active"` when that scan or
  mission completes or fails.
- A `Project` can only reference `Environment`s and a `Repository` that carry
  the same `projectId`.

### Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Active: repository connected (see docs/02-business-flows.md #1)
    Active --> Scanning: automation run or security/SEO scan starts
    Scanning --> Active: scan/execution completes or fails
    Active --> Archived: owner archives project
    Archived --> Active: owner restores project
    Archived --> [*]
```

### Owned entities and value objects

- `Repository` (entity, `src/shared/types/domain.ts` and
  `packages/contracts/project/models.ts`) — provider, URL, branches,
  languages.
- `RepositoryBranch` (entity) — per-branch commit/ahead/behind state.
- `Environment` (entity) — deployment target with `baseUrl`, `variables`,
  `secretKeys`.
- `ProjectMember` (entity, contracts) — project-scoped role assignment,
  distinct from `WorkspaceMember`.
- `ProjectPipeline` (value object, contracts) — CI provider/status snapshot.
- `ProjectLanguage` (value object) — `{ name, percentage }`.

### Domain events

Documented target events (module reserved, not yet populated in
`packages/contracts/project/events.ts` beyond its scaffold): `project.created`,
`project.repositoryConnected`, `project.scoreRecomputed`,
`project.statusChanged`, `project.archived`.

## 6. Aggregate: Mission

`Mission` is the orchestration aggregate behind the Home/Copilot experience
(`src/features/home`, routed at `/`, `src/routes/index.tsx`) and is fully
modeled in `packages/contracts/mission/models.ts`.

### Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `tenantId`, `workspaceId` | `ID` | yes | Tenant/workspace scope. |
| `projectId` | `ID` | no | Target project, if the mission is project-scoped. |
| `target` | `string` | yes | Human-readable mission target (URL, repo, etc.). |
| `startedAt` | `ISODateString` | yes | Start timestamp. |
| `status` | `MissionStatus` | yes | `running \| completed \| failed`. |
| `progress` | `number` | yes | 0-100 aggregate progress. |
| `etaSeconds` | `number` | yes | Estimated remaining time. |
| `currentStageId` | `string` | yes | Points into `stages`. |
| `stages` | `MissionStage[]` | yes | Ordered stage state machine, see below. |
| `scanIds`, `findingIds`, `remediationIds` | `ID[]` | yes | Cross-aggregate references only. |
| `resultHref` | `string` | yes | Route to the mission's landing result. |

### Invariants

- `currentStageId` must always reference an element of `stages`.
- `stages` progress strictly in `order`; a stage cannot be `Done` while an
  earlier stage is `Pending`.
- `status = "completed"` requires every stage in `stages` to be `Done`;
  `status = "failed"` requires at least one stage `Failed`.
- `scanIds`, `findingIds`, `remediationIds` are append-only over the life of
  the mission; nothing is ever removed from these arrays once added.

### Lifecycle — mission status

```mermaid
stateDiagram-v2
    [*] --> Running: mission.started
    Running --> Completed: all stages Done
    Running --> Failed: any stage Failed
    Completed --> [*]
    Failed --> [*]
```

### Lifecycle — `MissionStage.state`

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Running: stage becomes currentStageId
    Running --> Done: stage.logs finalized, progress = 100
    Running --> Failed: stage error
    Done --> [*]
    Failed --> [*]
```

### Owned entities and value objects

- `MissionStage` (entity) — `id`, `label`, `description`, `state`,
  `progress`, `logs: string[]`.
- `WorkspaceSnapshot` (value object) — read-model summary of workspace
  activity used by the Home surface (`activeScan`, `criticalFindings`,
  `releaseReadiness`, ...), not persisted as part of the `Mission` aggregate.
- `SuggestedAction` / `ActionOutcome` / `ActionTarget` (value objects) — the
  Copilot's next-best-action recommendations, keyed by `ActionMode` (`wizard
  \| launch \| resume \| navigate`) and `ActionStatus`.

### Domain events (`packages/contracts/mission/events.ts`)

`mission.started`, `mission.stageAdvanced` (`{ missionId, stageId }`),
`mission.completed`, `mission.failed` (`{ missionId, reason }`),
`mission.actionDispatched` (`{ actionId }`).

## 7. Aggregate: Scan

Scan is modeled per detection module rather than as one shared frontend type
today: Security's `SecurityScan` (`src/services/security/types.ts`) and SEO's
scan types (`src/services/seo/types.ts`) are the concrete implementations;
`packages/contracts/scan/enums.ts` defines the shared vocabulary
(`ScanKind: "security-scan" | "seo-audit"`, `ScanProfileKind`, `ScanScope`,
`ScanTargetType`, `ScanArtifactKind`) that a future unified `Scan` aggregate
(`packages/contracts/scan/models.ts`, reserved) will use to generalize both.

### Fields (as implemented today, `SecurityScan`)

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity (`AuditableEntity`). |
| `name` | `string` | yes | Scan label. |
| `profile` | `ScanProfileKind` | yes | `quick \| full \| scheduled \| custom`. |
| `engines` | `string[]` | yes | Analyzer engines invoked. |
| `domains` | `SecurityDomain[]` | yes | `web, api, authentication, authorization, dependency, secrets, configuration, cloud, container, network`. |
| `targets` | `ScanTarget[]` | yes | Assets under scan. |
| `status` | `ExecutionStatus` | yes | Shared with Automation's `Execution.status` enum. |
| `progress` | `number` | yes | 0-100. |
| `currentPhase` | `string` | yes | Human-readable phase label. |
| `findings` | `Record<Severity, number>` | yes | Denormalized rollup, kept in sync with emitted `Finding`s. |
| `artifacts` | `ScanArtifact[]` | yes | SARIF/HAR/screenshot/log/SBOM/report outputs. |

### Invariants

- `targets` must all belong to the same `projectId` the scan is launched
  against.
- `findings` totals must equal the count of `Finding` rows created with
  `firstSeenAt` between `startedAt` and `finishedAt` for this scan.
- A scan cannot transition to `status = "completed"` (mapped from
  `ExecutionStatus.Completed`) while `progress < 100`.

### Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Queued
    Queued --> Starting
    Starting --> Running
    Running --> Waiting: rate-limited/paused
    Waiting --> Running
    Running --> Retrying: transient engine failure
    Retrying --> Running
    Running --> Completed: findings emitted, artifacts persisted
    Running --> Failed: unrecoverable engine error
    Running --> Cancelled: user cancels
    Completed --> [*]
    Failed --> [*]
    Cancelled --> [*]
```

(`ExecutionStatus`, `src/shared/enums/index.ts`, shared verbatim by
`Execution` in automation and `SecurityScan` in security.)

### Owned entities and value objects

- `ScanTarget` (value object) — `assetId` plus target-specific parameters.
- `ScanArtifact` (entity) — kind (`ScanArtifactKind`), storage reference.
- `SurfaceEntry` (entity, `src/services/security/types.ts`,
  `packages/contracts/security/models.ts`) — discovered attack-surface item
  produced as a scan side effect (`domain, subdomain, port, service,
  certificate, dns, technology`).

### Domain events (`packages/contracts/security/events.ts`, reused as the
Scan vocabulary until `scan/events.ts` is populated)

`security.scan.started` (`{ scanId, profile }`),
`security.scan.completed` (`{ scanId, findings }`),
`security.scan.failed` (`{ scanId, reason }`).

## 8. Aggregate: Finding

### Fields (canonical, `src/shared/types/domain.ts`)

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `projectId` | `ID` | yes | Owning project. |
| `ruleId` | `ID` | yes | Reference to the `Rule` that detected it. |
| `title`, `description` | `string` | yes | Human-readable content. |
| `severity` | `Severity` | yes | `critical \| high \| medium \| low \| info`. |
| `riskLevel` | `RiskLevel` | yes | `critical \| high \| moderate \| low \| negligible`. |
| `status` | `IssueStatus` | yes | See lifecycle below. |
| `filePath`, `line` | `string`, `number` | no | Source location, when applicable. |
| `cwe`, `cve`, `cvssScore` | `string`, `string`, `number` | no | Security classification fields. |
| `firstSeenAt`, `lastSeenAt` | `ISODateString` | yes | Detection window; `lastSeenAt` advances on every re-detection by a subsequent scan. |
| `assigneeId` | `ID` | no | Owner responsible for triage/fix. |

The remediation-module elaboration, `RemediationFinding`
(`src/services/remediation/types.ts`), adds `sourceModule: SourceModule`
(`automation \| security \| seo \| performance \| accessibility \| business \|
code-quality \| ai-security \| backend-analysis`), `analyzer: AnalyzerId`,
`priority: Priority`, and `confidence: number` — the same logical entity
viewed from the Fix Center.

### Invariants

- `firstSeenAt <= lastSeenAt` always.
- A `Finding` cannot exist without a resolvable `ruleId` and `projectId`.
- Reopening (`status: "reopened"`) is only reachable from `"resolved"` or
  `"closed"`, never from `"open"`.
- `status = "ignored"` requires a recorded actor (`assigneeId` or triage
  actor) — findings are never silently suppressed without attribution.

### Lifecycle (`IssueStatus`, `src/shared/enums/index.ts`)

```mermaid
stateDiagram-v2
    [*] --> Open: scan/execution detects finding
    Open --> Triaged: analyst reviews
    Triaged --> InProgress: fix work begins
    Triaged --> Ignored: false positive / accepted risk
    InProgress --> Resolved: fix verified
    Resolved --> Closed: closure confirmed
    Resolved --> Reopened: verification regresses
    Closed --> Reopened: re-detected by a later scan
    Reopened --> InProgress
    Ignored --> [*]
    Closed --> [*]
```

### Owned entities and value objects

- `Rule` (referenced entity, not owned — many findings share one `Rule`).
- `Recommendation` (value object, `src/shared/types/domain.ts`) —
  AI-authored remediation suggestion, `confidence`, `effort`, `impact`.

### Domain events

`packages/contracts/security/events.ts` provides the closest implemented
vocabulary: `security.vulnerability.detected` (`{ vulnerabilityId, domain,
severity }`), `security.vulnerability.statusChanged` (`{ vulnerabilityId,
from, to }`), `security.exception.requested` / `security.exception.decided`
(`{ exceptionId, findingId, status }` — `ApprovalStatus`),
`security.policy.violated` (`{ policyId, findingId, severity }`). A
module-neutral `finding.*` vocabulary is reserved in
`packages/contracts/finding/` pending that module's population.

## 9. Aggregate: Fix (remediation)

Modeled today as a small cluster in `src/services/remediation/types.ts`:
`FixProposal` (aggregate root for the fix-authoring workflow) with
`FixOption` children and a generated `Patch`/`PatchBundle`.

### Fields — `FixProposal`

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `findingId` | `ID` | yes | The `Finding` this fix addresses (one active proposal per finding). |
| `title`, `summary` | `string` | yes | Proposal content. |
| `status` | `FixStatus` | yes | See lifecycle below. |
| `approval` | `ApprovalStatus` | yes | `draft \| pending \| approved \| rejected \| expired`. |
| `whySafer` | `string` | yes | AI-authored rationale. |
| `changeExplanations` | `{ file, change, reason }[]` | yes | Per-file explanation. |
| `options` | `FixOption[]` | yes | Candidate implementations. |
| `selectedOptionId` | `ID` | yes | Must reference an element of `options`. |
| `regressionRisk` | `RiskLevel` | yes | Estimated blast radius. |
| `rollback` | `string` | yes | Documented rollback procedure. |

`FixOption` carries a `diff: FixDiff` (`before`, `after`, unified diff lines,
`additions`/`deletions`) and its own `risk`/`confidence`/`estimatedMinutes`.
The canonical `Patch` entity in `src/shared/types/domain.ts` is the
lighter-weight, already-materialized counterpart: `findingId`,
`recommendationId?`, `filePath`, `diff: string`, `approvalStatus`,
`authoredBy: "ai" | "human"`, `testsPassed?: boolean`.

### Invariants

- `selectedOptionId` must reference one of `options[].id`.
- A `FixProposal` can only reach `status: "applied"` if `approval ===
  "approved"`.
- At most one non-rejected `FixProposal` may be active per `findingId` at a
  time (superseding proposals must reject or supersede the prior one).

### Lifecycle (`FixStatus`, `src/services/remediation/types.ts`)

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Proposed: AI/engineer submits options
    Proposed --> InReview: assigned reviewer
    InReview --> Accepted: reviewer approves
    InReview --> Rejected: reviewer rejects
    Accepted --> Applied: patch applied to branch
    Rejected --> Draft: revised and resubmitted
    Applied --> [*]
    Rejected --> [*]
```

### Owned entities and value objects

- `FixOption`, `FixDiff` (value objects).
- `PatchBundle` (aggregate output — produced by `PatchGeneratorService.build`).

### Domain events

Reserved in `packages/contracts/remediation/` (not yet populated); documented
target events: `remediation.fix.proposed`, `remediation.fix.optionSelected`,
`remediation.fix.decided`, `remediation.fix.applied`.

## 10. Aggregate: Verification

### Fields — `VerificationRun` (`src/services/remediation/types.ts`)

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `findingId` | `ID` | yes | Finding being re-verified after a fix. |
| `outcome` | `VerificationOutcome` | yes | `passed \| failed \| needs-review \| running`. |
| `startedAt`, `finishedAt` | `ISODateString` | yes/no | Run window. |
| `triggeredBy` | `string` | yes | Actor or automation trigger. |
| `steps` | `VerificationStep[]` | yes | Ordered verification checks. |
| `before`, `after` | `{ label, value }[]` | yes | State snapshots for comparison. |

### Invariants

- `outcome = "passed"` requires every `VerificationStep` in `steps` to be
  `"passed"`.
- A `VerificationRun` can only be created after a `Patch`/`FixProposal`
  reaches `Applied`/`applied`.
- `outcome = "failed"` on the latest run for a `findingId` blocks that
  finding from being counted toward release readiness (see
  `ReleaseAssessment.blockingIssues` in `src/services/release/types.ts`).

### Lifecycle (`VerificationStep.status`)

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Running
    Running --> Passed
    Running --> Failed
    Passed --> [*]
    Failed --> [*]
```

### Owned entities and value objects

- `VerificationStep` (entity).
- `RegressionAnalysis` (related read model, `src/services/remediation/types.ts`)
  — `sideEffects`, `affectedModules`, produced from a `VerificationRun`.

### Domain events

Reserved; documented target events: `remediation.verification.started`,
`remediation.verification.completed` (`{ findingId, outcome }`),
`remediation.verification.regressed`.

## 11. Aggregate: Release

### Fields — `ReleaseAssessment` (`src/services/release/types.ts`)

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `projectId` | `ID` | yes | Project under assessment. |
| `version` | `string` | yes | Release version identifier. |
| `environment` | `EnvironmentType` | yes | Target environment. |
| `applicationType` | `ApplicationType` | yes | `website \| api \| saas \| mobile \| desktop \| internal-system`. |
| `status` | `ReleaseStatus` | yes | See lifecycle below. |
| `readinessScore` | `number` | yes | Weighted rollup of `DimensionScore[]`. |
| `aiConfidence` | `number` | yes | AI copilot confidence in the readiness verdict. |
| `blockingIssues`, `openFindings` | `number` | yes | Rollups from `Finding`/`QualityGate`. |
| `owner` | `string` | yes | Accountable release owner. |
| `targetDate` | `ISODateString` | yes | Planned release date. |

### Invariants

- `status = "released"` requires every blocking `QualityGate` (`blocking:
  true`) to have `status: "passed"` or `"overridden"` with a recorded
  `overriddenBy`.
- `readinessScore` is a pure function of `DimensionScore[]`
  (`score * weight`, normalized) and must never be set independently of its
  dimensions.
- `PipelineStage.order` values are unique and contiguous per assessment.
- `ApprovalRecord.required = true` entries must all reach a terminal
  `ApprovalStatus` (`approved`/`rejected`/`expired`) before `status` can leave
  `"awaiting-approval"`.

### Lifecycle (`ReleaseStatus`, `src/services/release/types.ts`)

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> InProgress: assessment started
    InProgress --> Blocked: a blocking gate fails
    Blocked --> InProgress: blocking issue resolved
    InProgress --> AwaitingApproval: all gates pass
    AwaitingApproval --> Approved: required approvals granted
    AwaitingApproval --> Rejected: an approver rejects
    Rejected --> InProgress: revisions requested
    Approved --> Released: deployed to target environment
    Released --> RolledBack: production incident
    RolledBack --> [*]
    Released --> [*]
```

### Owned entities and value objects

- `DimensionScore` (value object) — per-`ReleaseDimension` score/weight.
- `QualityGate` (entity) — pass/fail gate with `overridePolicy`.
- `PipelineStage` (entity) — ordered CI/CD stage snapshot.
- `ApprovalRecord` (entity) — signer, role, decision.
- `ReleaseComment`, `ReleaseEvidence` (entities) — collaboration and
  attached proof artifacts.

### Domain events

Reserved in `packages/contracts/release/`; documented target events:
`release.assessment.created`, `release.gate.evaluated`,
`release.approval.requested`, `release.approval.decided`,
`release.released`, `release.rolledBack`.

## 12. Aggregate: Report

### Fields — `ReportDefinition` (`src/services/reports/types.ts`) and canonical
`Report` (`src/shared/types/domain.ts`)

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `ID` | yes | Identity. |
| `projectId` | `ID` | no | Scope, if project-specific. |
| `name` | `string` | yes | Report title. |
| `type` | `ReportType` | yes | `execution \| coverage \| security \| quality \| compliance \| release \| executive` (`src/shared/enums`). |
| `module` | `ReportModule` | yes (definition) | `release \| automation \| security \| quality \| ai-review \| compliance \| platform`. |
| `period` | `{ from, to }` | yes | Reporting window (canonical `Report`). |
| `format` | `ExportFormat` | yes | `csv \| json \| pdf \| xlsx \| html \| sarif \| junit`. |
| `status` | `"queued" \| "generating" \| "ready" \| "failed"` | yes | Generation lifecycle. |
| `generatedBy` | `string` | yes | Actor or schedule that triggered generation. |
| `url`, `sizeBytes` | `string`, `number` | no | Populated once `status = "ready"`. |

### Invariants

- `url`/`sizeBytes` are only present once `status = "ready"`; a report in any
  other status must not expose a stale download link.
- A `ScheduledReport` (`src/services/reports/types.ts`) always references an
  existing `ReportDefinition` via `reportId` and is the only mechanism that
  creates recurring `Report` instances (`frequency`, `cron`, `recipients`).
- Reports are read-only projections: nothing in `src/services/reports/types.ts`
  or `packages/contracts` allows editing a generated `Report`'s content —
  only regeneration produces a new instance.

### Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Queued: schedule fires or user requests export
    Queued --> Generating
    Generating --> Ready: render succeeds
    Generating --> Failed: render error
    Ready --> [*]
    Failed --> [*]
```

### Owned entities and value objects

- `ScheduledReport` (entity) — recurrence configuration.
- `ReportDefinition` (value object/template) — sections, supported formats,
  audience.

### Domain events

Reserved in `packages/contracts/reports/`; documented target events:
`report.generationRequested`, `report.ready`, `report.failed`,
`report.scheduleCreated`.

## 13. Summary table — invariant enforcement today vs. target

| Rule | Enforced today | Enforcement point |
|---|---|---|
| Tenant/workspace scoping on every aggregate root | Partial (present in `packages/contracts`, implicit via `workspaceId` in `src/shared/types/domain.ts`) | Feature `queries.ts` filters by the active workspace context; no shared middleware yet. |
| Cross-aggregate reference by ID only | Yes, structurally | Every relationship field across `src/services/**/types.ts` and `packages/contracts/**/models.ts` is typed `ID`/`ID[]`. |
| Denormalized rollups stay in sync (`openFindings`, `findings`, `readinessScore`) | No (mock datasets seed fixed values; `src/services/*/dataset.ts`) | Documented target: recomputed by the ASP.NET Core application layer on every write to the source aggregate (`docs/05-system-architecture.md`). |
| Soft delete / retention | No (`status` fields only) | Documented target: `deletedAt` + retention worker, see 3.3 above. |
| Domain events published on state transitions | Partial (`packages/contracts/{mission,security}/events.ts` define shapes; `src/services/*/dataset.ts` never actually emits them) | Documented target: event bus, `docs/05-system-architecture.md` section 7. |
