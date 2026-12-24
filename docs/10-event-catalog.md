# 10. Event Catalog — Event-Driven Architecture

Status: target architecture for the ASP.NET Core backend that will replace the
current in-memory frontend simulation. The frontend (this repository) is
FROZEN and contains no message bus; it currently *simulates* asynchronous
work with `jobService` (`src/services/core/jobs.ts`, phases in `JobPhase`),
`notificationService` (`src/services/core/notifications.ts`), and status
enums such as `ExecutionStatus`, `ApprovalStatus`, `FixStatus`,
`VerificationOutcome`, and `IssueStatus` (`src/shared/enums/index.ts`,
`src/services/remediation/types.ts`). This document defines the domain event
vocabulary the backend must emit so the existing UI surfaces (job progress,
the notification center, dashboards, audit log) can be served by a real
event-driven system without changing any frontend contract.

Every event listed here corresponds to a state transition already modeled in
the frontend as an enum value, a service-contract method, or a
`jobService`/`notificationService` phase. Where an event has no exact 1:1
frontend enum today (e.g., release-gate or team/settings events), it is
derived from the corresponding service contract in
`src/services/release`, `src/services/team`, and the settings/automation/seo
feature modules, and is namespaced accordingly.

## 10.1 Event envelope

All domain events share one envelope. Producers populate every field;
consumers must never process an event that fails envelope validation.

| Field | Type | Description |
|---|---|---|
| `id` | `string` (UUID v7) | Unique event id, time-ordered. Never reused, even on redelivery. |
| `name` | `string` | Fully qualified event name, e.g. `mission.completed.v1`. |
| `occurredAt` | ISO-8601 string | Timestamp the fact became true in the producing service (not the publish time). |
| `tenantId` | `string` | Owning tenant. Mirrors `PlatformContextValue.organizationName` resolution at the API layer — every event MUST be tenant-scoped. |
| `workspaceId` | `string` | Owning workspace, mirrors `PlatformContextValue.workspaceName`. |
| `actorId` | `string \| "system"` | User or service principal that caused the event. `"system"` for scheduler/automation-triggered facts. |
| `correlationId` | `string` | Identifies the end-to-end business transaction (e.g., one mission run). Propagated across every event in a choreography. |
| `causationId` | `string \| null` | The `id` of the event (or command) that directly caused this one. Forms a causal chain within a `correlationId`. |
| `version` | `integer` | Schema version of `payload` for this event `name`. Encoded in the name suffix (`.v1`, `.v2`) per §10.5. |
| `payload` | `object` | Event-specific data. See per-event schema in §10.3. |

```ts
interface EventEnvelope<TPayload> {
  id: string;
  name: string;
  occurredAt: string;
  tenantId: string;
  workspaceId: string;
  actorId: string;
  correlationId: string;
  causationId: string | null;
  version: number;
  payload: TPayload;
}
```

Transport: events are published to a durable log (e.g., Kafka/Service Bus
topic per bounded context) and fanned out to consumers via subscriptions.
The frontend never subscribes to the bus directly; it observes projections
through TanStack Query polling/refetch and a notification stream
(`notificationService.subscribe`, `connectJobNotifications` in
`src/services/core/notifications.ts`), which the backend keeps consistent by
reacting to these events and updating read models.

## 10.2 Bounded contexts and topics

| Context | Topic prefix | Frontend surface driven by projections of this topic |
|---|---|---|
| Mission orchestration | `mission.*` | Home mission control (`src/features/home`), job engine (`jobService`) |
| Security scanning | `scan.*` | Security Operations Center (`src/features/security`, `src/services/security`) |
| Findings & triage | `finding.*` | Remediation Center explorer (`src/services/remediation`), AI Security investigations (`src/services/ai-security`) |
| Remediation / fixes | `fix.*` | Fix workspace, diff viewer, patch generator (`src/services/remediation/types.ts`: `FixWorkspaceService`, `PatchGeneratorService`) |
| Verification & regression | `validation.*`, `regression.*` | `RemediationVerificationService`, `RegressionService` |
| Release governance | `release.*` | Release module (`src/services/release`) |
| Reporting | `report.*` | Reports module (`src/features/reports`) |
| Notifications | `notification.*` | Notification center (`src/services/core/notifications.ts`) |
| Audit | `audit.*` | Audit log (`Permission.AuditRead`, `src/features/security` / audit views) |
| Automation | `automation.*` | Automation runs/queue (`src/services/automation`) |
| SEO | `seo.*` | SEO module (`src/services/seo`) |
| Team & settings | `team.*`, `settings.*` | Team module (`src/services/team`), settings feature |

## 10.3 Master event table

Delivery guarantee legend: **AL** = at-least-once (consumers must be
idempotent), **EO** = effectively-once via idempotency key dedup, **BE** =
best-effort (safe to drop, e.g., pure UI notifications).

| Event | Producer (aggregate/service) | Consumers | Payload (key fields) | Delivery | Idempotency key | Retention |
|---|---|---|---|---|---|---|
| `mission.created.v1` | Mission aggregate (orchestrates a full assurance run analogous to `jobService.start` with `kind` spanning security/automation/seo) | Notification service, Audit service, Dashboard projector | `missionId, projectId, kind, trigger (TriggerType), requestedBy` | AL | `missionId` | 400 days (audit-linked) |
| `mission.started.v1` | Mission aggregate | Job/progress projector, Notification service | `missionId, startedAt, phases: JobPhase[]` | AL | `missionId:started` | 90 days |
| `mission.completed.v1` | Mission aggregate | Dashboard projector, Report service, Notification service, Audit service | `missionId, finishedAt, durationMs, outcomeSummary` | EO | `missionId:completed` | 400 days |
| `mission.failed.v1` | Mission aggregate | Notification service, Audit service, Alerting | `missionId, failedAt, error, phase (JobPhase)` | AL | `missionId:failed` | 400 days |
| `scan.queued.v1` | Scan service (`src/services/security`: `scanService`) | Scan worker pool, Dashboard projector | `scanId, missionId, module (SourceModule), profileId` | AL | `scanId:queued` | 90 days |
| `scan.started.v1` | Scan worker | Job/progress projector, Notification service | `scanId, startedAt, target` | AL | `scanId:started` | 90 days |
| `scan.progress.v1` | VulnRevealer scan worker | Job/progress projector, Security scans read model | `scanId, phase, progress, executedChecks, totalChecks` | BE | `scanId:progress:{phase}:{progress}` | 30 days |
| `scan.reverify.requested.v1` | Security scan service (`TriggerReverifyScanCommand`) | VulnRevealer scan worker, Audit service | `scanId, findingId, baselineScanId, targetIdentifier, requestedBy` | AL | `scanId:reverify:requested` | 400 days |
| `scan.reverify.completed.v1` | VulnRevealer scan worker | Finding service, Remediation verification projector, Report service, Audit service | `scanId, findingId, outcome (passed/failed/needs-review), beforeSummary, afterSummary` | EO | `scanId:reverify:completed` | 400 days |
| `scan.completed.v1` | Scan worker | Finding service, Report service, Notification service, Audit service | `scanId, finishedAt, findingsCount, severityBreakdown` | EO | `scanId:completed` | 400 days |
| `scan.failed.v1` | Scan worker | Notification service, Audit service, Alerting | `scanId, failedAt, error` | AL | `scanId:failed` | 400 days |
| `finding.detected.v1` | Finding ingestion (Security / VulnRevealer / AI Security / SEO / Remediation analyzers, `SourceModule`, `AnalyzerId`) | Remediation explorer projector, AI investigation service, Notification service | `findingId, key, fingerprint, sourceModule, analyzer, severity (Severity), projectId, location` | AL | `findingId:detected` | 2 years (compliance) |
| `finding.verified.v1` | Finding verification handler | Remediation verification projector, Report service, Audit service | `findingId, reverifyScanId, outcome, verifiedAt` | EO | `findingId:verified:{reverifyScanId}` | 2 years |
| `finding.triaged.v1` | Triage action (`FindingExplorerService.updateStatus`, `IssueStatus`) | Audit service, Dashboard projector | `findingId, previousStatus, newStatus (IssueStatus), actorId` | AL | `findingId:triaged:{version}` | 2 years |
| `finding.suppressed.v1` | Triage/exception action (`exceptionService`, `IssueStatus.Ignored`) | Audit service, Compliance/exception service | `findingId, reason, expiresAt, approvedBy` | AL | `findingId:suppressed` | 2 years |
| `fix.generated.v1` | Fix workspace (`FixWorkspaceService.generate`, `FixStatus.Proposed`) | Notification service, AI evaluation harness, Audit service | `fixId, findingId, optionIds[], recommendedOptionId, confidence` | AL | `fixId:generated` | 2 years |
| `fix.approved.v1` | Approval workflow (`FixWorkspaceService.decide` = `accept`, `ApprovalStatus.Approved`) | Patch generator, Audit service, Notification service | `fixId, approvedBy, approvedAt, selectedOptionId` | EO | `fixId:approved` | 2 years |
| `fix.rejected.v1` | Approval workflow (`decide` = `reject`, `ApprovalStatus.Rejected`) | Audit service, Notification service | `fixId, rejectedBy, reason` | AL | `fixId:rejected` | 2 years |
| `fix.applied.v1` | Patch application (`PatchGeneratorService.build` + apply, `FixStatus.Applied`) | Validation service, Release service, Audit service, Notification service | `fixId, patchId, branchName, commitSha, appliedBy` | EO | `fixId:applied` | 2 years |
| `validation.started.v1` | Verification service (`RemediationVerificationService.rerun`, `VerificationOutcome.Running`) | Dashboard projector, Notification service | `runId, findingId, fixId, triggeredBy` | AL | `runId:started` | 90 days |
| `validation.completed.v1` | Verification service (`VerificationOutcome.Passed/Failed/NeedsReview`) | Regression service, Release gate service, Audit service, Notification service | `runId, outcome (VerificationOutcome), steps[], durationMs` | EO | `runId:completed` | 1 year |
| `regression.detected.v1` | Regression service (`RegressionService.analyze`) | Release gate service, Notification service, Audit service | `findingId, sideEffects[], affectedModules[], riskLevel (RiskLevel)` | AL | `findingId:regression:{runId}` | 1 year |
| `release.gate.evaluated.v1` | Release governance (`src/services/release`) | Notification service, Audit service, Dashboard projector | `releaseId, gateId, result (pass/fail/warn), criteria[]` | AL | `releaseId:gate:{gateId}` | 2 years |
| `release.approved.v1` | Release approval workflow (`ApprovalStatus.Approved`, separation-of-duties enforced per §11) | Deployment pipeline trigger, Audit service, Notification service | `releaseId, approvedBy, approvedAt, gateResults[]` | EO | `releaseId:approved` | 2 years |
| `release.blocked.v1` | Release governance | Notification service, Audit service | `releaseId, blockedReason, failedGates[]` | AL | `releaseId:blocked` | 2 years |
| `report.generated.v1` | Report service (`src/features/reports`, `RemediationReportKind`, `ReportType`) | Notification service, Storage/export service, Audit service | `reportId, kind, format (ExportFormat), sizeKb, generatedBy` | AL | `reportId:generated` | 1 year (or export retention policy) |
| `report.scheduled.v1` | Report scheduling (settings-driven recurring export) | Scheduler, Notification service | `scheduleId, reportKind, cadence, recipients[]` | AL | `scheduleId:scheduled:{cadence}` | 1 year |
| `notification.sent.v1` | Notification service (`pushNotification`, `NotificationType`) | Notification center UI projector, Delivery adapters (email/Slack) | `notificationId, type (NotificationType), recipientId, entityType, entityId` | BE | `notificationId` | 30 days |
| `audit.event.recorded.v1` | Audit service (cross-cutting; consumes nearly every event above) | Audit log UI (`Permission.AuditRead`), Compliance export | `auditId, sourceEventId, actorId, action, resourceType, resourceId` | EO | `auditId` (derived from `sourceEventId`) | 7 years (compliance-grade, immutable) |
| `automation.run.started.v1` | Automation engine (`src/services/automation`) | Automation queue projector, Notification service | `runId, planId, triggeredBy (TriggerType)` | AL | `runId:started` | 90 days |
| `automation.run.completed.v1` | Automation engine | Dashboard projector, Remediation service (feeds findings), Notification service | `runId, outcome (ExecutionResult), totals { passed, failed, flaky }` | EO | `runId:completed` | 1 year |
| `automation.case.flaky.v1` | Automation engine flaky detector (`ExecutionResult.Flaky`) | Quality dashboard, Notification service | `caseId, runId, flakeScore, historicalOutcomes[]` | AL | `caseId:flaky:{runId}` | 1 year |
| `seo.audit.completed.v1` | SEO service (`src/services/seo`) | SEO dashboard projector, Task generator, Notification service | `auditId, projectId, score, issuesFound` | EO | `auditId:completed` | 1 year |
| `seo.task.created.v1` | SEO task generator | SEO tasks board, Notification service | `taskId, auditId, category, priority (Priority)` | AL | `taskId:created` | 1 year |
| `team.member.invited.v1` | Team service (`src/services/team`, `Permission.TeamManage`) | Notification service, Audit service | `invitationId, email, role (UserRole), invitedBy` | AL | `invitationId:invited` | 2 years |
| `team.member.role_changed.v1` | Team service | Audit service, Notification service, Permission cache invalidation | `userId, previousRole, newRole (UserRole), changedBy` | EO | `userId:role:{changedAt}` | 2 years |
| `settings.changed.v1` | Settings service (`Permission.SettingsManage`) | Audit service, Config cache invalidation, Notification service | `settingKey, previousValue, newValue, changedBy, approvalId?` | AL | `settingKey:{changedAt}` | 2 years |

## 10.4 Choreography: core mission pipeline

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant MissionSvc as Mission Service
    participant ScanSvc as Scan Service
    participant FindingSvc as Finding Service
    participant NotifSvc as Notification Service
    participant AuditSvc as Audit Service
    participant DashProj as Dashboard Projector

    User->>MissionSvc: Start mission (analyze/scan action)
    MissionSvc-->>NotifSvc: mission.created.v1
    MissionSvc-->>AuditSvc: mission.created.v1
    MissionSvc->>ScanSvc: dispatch scan(s)
    MissionSvc-->>NotifSvc: mission.started.v1
    ScanSvc-->>DashProj: scan.queued.v1
    ScanSvc-->>NotifSvc: scan.started.v1
    ScanSvc->>FindingSvc: emit findings
    FindingSvc-->>NotifSvc: finding.detected.v1 (per finding)
    FindingSvc-->>AuditSvc: finding.detected.v1
    ScanSvc-->>DashProj: scan.completed.v1
    ScanSvc-->>AuditSvc: scan.completed.v1
    MissionSvc-->>DashProj: mission.completed.v1
    MissionSvc-->>NotifSvc: mission.completed.v1
    MissionSvc-->>AuditSvc: mission.completed.v1
```

If any scan fails, `scan.failed.v1` propagates and the mission aggregate
publishes `mission.failed.v1` instead of `mission.completed.v1`; consumers
must treat these as mutually exclusive terminal events per `correlationId`.

## 10.5 Choreography: fix → verification → release chain

```mermaid
sequenceDiagram
    autonumber
    participant Finding as Finding Service
    participant FixSvc as Fix Workspace
    participant Approver
    participant PatchSvc as Patch Generator
    participant ValSvc as Validation Service
    participant RegSvc as Regression Service
    participant RelSvc as Release Service
    participant AuditSvc as Audit Service

    Finding-->>FixSvc: finding.detected.v1
    FixSvc-->>AuditSvc: fix.generated.v1
    FixSvc->>Approver: request approval (requester != approver)
    Approver-->>FixSvc: fix.approved.v1 / fix.rejected.v1
    FixSvc->>PatchSvc: build patch (on approval)
    PatchSvc-->>ValSvc: fix.applied.v1
    ValSvc-->>RegSvc: validation.completed.v1
    RegSvc-->>RelSvc: regression.detected.v1 (if regressions found)
    RelSvc-->>AuditSvc: release.gate.evaluated.v1
    RelSvc-->>AuditSvc: release.approved.v1 / release.blocked.v1
```

A release gate MUST NOT evaluate to pass while an open
`regression.detected.v1` with `riskLevel` of `critical` or `high` exists for
any fix in scope; see the release-approval workflow in
`docs/11-permission-model.md` §11.6.

## 10.6 Event versioning and evolution policy

1. **Additive changes only within a version.** New optional fields may be
   added to `payload` without bumping `version`; consumers must ignore
   unknown fields.
2. **Breaking changes require a new version suffix.** Renaming, removing, or
   changing the type/semantics of a field requires publishing under
   `<name>.v{n+1}` on a new topic partition/subject while the previous
   version continues to be emitted for a deprecation window (minimum 90
   days) so slow consumers are not broken.
3. **Dual-write during migration.** Producers emit both `vN` and `vN+1`
   during the deprecation window. Consumers migrate on their own schedule
   and producers stop `vN` only after telemetry shows zero consumption.
4. **Schema registry.** Every payload schema is registered (e.g., JSON
   Schema or Avro) and CI rejects producer changes that are not backward
   compatible with the registered schema for the current version.
5. **Envelope stability.** The envelope (§10.1) is versioned independently
   and changes even more conservatively than payloads, since every consumer
   depends on it.

## 10.7 Dead-letter and replay strategy

- **Dead-letter queue (DLQ) per topic.** Any event that fails consumer
  processing after the configured retry policy (exponential backoff, max 5
  attempts) is moved to `<topic>.dlq` with the original envelope plus a
  `failureReason` and `attempt` count.
- **Poison-message isolation.** DLQ consumption never blocks the live topic;
  operators triage the DLQ out of band.
- **Idempotent replay.** Because every event carries an idempotency key
  (§10.3), replaying a DLQ message or re-publishing a historical event is
  always safe — consumers dedupe on the key before applying side effects.
- **Correlation-scoped replay.** Operators may replay an entire
  `correlationId` (e.g., a whole mission) to rebuild a read model; consumers
  must be able to rebuild projections purely from the event stream (event
  sourcing for the projector layer, not necessarily for the aggregates
  themselves).
- **Audit immutability exception.** `audit.event.recorded.v1` is never
  replayed destructively; audit projections are append-only and a replay
  only backfills gaps, never overwrites existing audit rows.
- **Alerting.** DLQ depth per topic is a first-class SLO metric; sustained
  growth pages the on-call engineer responsible for that bounded context.

## 10.8 Producer / consumer matrix

| Consumer service | Subscribes to |
|---|---|
| Notification service | `mission.*`, `scan.*`, `finding.detected.v1`, `fix.*`, `validation.completed.v1`, `regression.detected.v1`, `release.*`, `report.generated.v1`, `automation.*`, `seo.*`, `team.member.invited.v1`, `settings.changed.v1` |
| Audit service | every event in §10.3 (audit is a universal consumer; also the producer of `audit.event.recorded.v1`) |
| Dashboard/read-model projector | `mission.*`, `scan.completed.v1`, `finding.*`, `automation.run.completed.v1`, `release.gate.evaluated.v1`, `seo.audit.completed.v1` |
| Finding service | `scan.completed.v1` |
| Fix workspace | `finding.detected.v1` |
| Patch generator | `fix.approved.v1` |
| Validation service | `fix.applied.v1` |
| Regression service | `validation.completed.v1` |
| Release service | `regression.detected.v1`, `validation.completed.v1` |
| Report service | `mission.completed.v1`, `release.approved.v1` (for release/report bundling) |
| Compliance/exception service | `finding.suppressed.v1` |
| Permission cache invalidation | `team.member.role_changed.v1` |
| Config cache invalidation | `settings.changed.v1` |

Every consumer above must be independently idempotent and must not assume
delivery order across topics — only ordering within a single
`correlationId` on the choreography diagrams in §10.4/§10.5 is guaranteed.
