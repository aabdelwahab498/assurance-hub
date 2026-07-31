# 02 — Business Flows

This document traces the end-to-end business flows the platform's data model and
routes are designed to support. Each flow cites the routes involved (all verified
against `src/routes`) and the domain types that carry state (verified against
`src/shared/types/domain.ts` and `src/services/*/types.ts`).

## 1. Onboarding a project

A Workspace owner connects a repository, which becomes a `Project`
(`src/shared/types/domain.ts`) scoped to a `workspaceId`.

```mermaid
sequenceDiagram
    actor Owner as Owner / Admin
    participant UI as Projects UI (/projects)
    participant PS as projectService (src/services/projectService.ts)
    participant DS as In-memory dataset (src/services/dataset.ts)

    Owner->>UI: Open /projects, click "Connect repository"
    UI->>PS: create(CreateProjectInput)
    PS->>DS: insert Project { provider, repositoryUrl, defaultBranch, environment }
    DS-->>PS: Project { id, status: "active" }
    PS-->>UI: Project
    UI->>Owner: Redirect to /projects/$projectId
    Owner->>UI: Configure environments, members, tags on /projects/$projectId
```

Route path: `/projects` (list, `src/routes/projects/index.tsx`), detail at
`/projects/$projectId` (`src/routes/projects/$projectId.tsx`). `CreateProjectInput`
(`src/services/projectService.ts`) captures `name`, `provider`, `repositoryUrl`,
`defaultBranch`, `environment`, and optional `tags`; the created `Project` starts
with `status: "active"` and zeroed quality/security scores pending the first
automation run and security scan.

## 2. Running an automation plan

```mermaid
sequenceDiagram
    actor QA as QA Engineer
    participant Plans as /automation/plans
    participant Queue as /automation/queue
    participant Run as /automation/runs.$runId
    participant Svc as automation service (src/services/automation)

    QA->>Plans: Select TestPlan, choose environment + browsers/devices
    Plans->>Svc: RunRequest { planId, environmentId, targets }
    Svc-->>Queue: Execution queued (ExecutionState: "queued" -> "starting")
    Queue->>Run: Execution transitions "running"
    Run->>Run: Each TestStep executes; StepAssertion evaluated
    Run-->>QA: ExecutionResult per TestCase (passed/failed/blocked/skipped/flaky)
    Run->>Svc: Persist Execution.totals, artifactIds (screenshots, videos, HAR)
    Run-->>QA: Navigate to /automation/reports for the finished run
```

Routes: `/automation/plans`, `/automation/queue`, `/automation/runs`,
`/automation/runs.$runId`, `/automation/reports` (all under
`src/routes/automation/`). State machine for a run follows
`ExecutionState`/`ExecutionStatus` (`src/services/automation/types.ts`,
`src/shared/enums/index.ts`): `queued -> starting -> running -> (waiting|retrying)*
-> completed|failed|cancelled`. Per-case outcome uses `ResultStatus`/
`ExecutionResult`: `passed | failed | blocked | skipped | flaky | running`.

## 3. Running a security scan

```mermaid
flowchart LR
    A["/security/scans: configure ScanProfile"] --> B["SecurityScan created\nstatus: queued"]
    B --> C["status: running\nprogress, currentPhase tracked"]
    C --> D["Engines execute across SecurityDomain[]\n(web, api, auth, dependency, secrets, ...)"]
    D --> E["Findings written as Vulnerability records\n(severity, cvssScore, epss, cwe, owasp)"]
    E --> F["ScanArtifact[] captured\n(sarif, har, screenshot, log, sbom, report)"]
    F --> G["status: completed\nSecurityAsset.findings tally updated"]
    G --> H["/security/vulnerabilities.index for triage"]
```

Routes: `/security/scans` to launch and monitor (`src/routes/security/scans.tsx`),
findings triage at `/security/vulnerabilities.index` and detail at
`/security/vulnerabilities.$findingId`. Domain types: `SecurityScan`, `ScanProfile`,
`ScanTarget`, `ScanArtifact`, `Vulnerability` (all in `src/services/security/types.ts`).

## 4. Triaging a finding

```mermaid
sequenceDiagram
    actor Sec as Security Analyst
    participant Detail as /security/vulnerabilities.$findingId
    participant Rem as /remediation/findings
    participant Task as RemediationTask

    Sec->>Detail: Review Vulnerability (attackPath, references, evidenceIds)
    Sec->>Detail: Update status via IssueStatus lifecycle
    Note over Detail: open -> triaged -> in-progress -> resolved|closed\n(or reopened / ignored)
    Sec->>Rem: Finding surfaces as RemediationFinding (sourceModule: "security")
    Rem->>Task: Create RemediationTask { findingId, assignee, effort, checklist }
    Sec->>Detail: Optionally file SecurityException (ApprovalStatus workflow)
```

Routes: `/security/vulnerabilities.$findingId` (detail/triage),
`/security/exceptions.tsx` (risk-acceptance workflow), `/remediation/findings`
(cross-module finding queue). `IssueStatus` (`src/shared/enums/index.ts`) drives
the triage state machine: `open -> triaged -> in-progress -> resolved -> closed`,
with `reopened` and `ignored` as exit/re-entry states.

## 5. Generating and approving an AI fix

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant Explorer as /remediation/explorer
    participant FixUI as /remediation/fix
    participant Diff as /remediation/diff
    participant Root as /remediation/root-cause

    Dev->>Explorer: Select RemediationFinding
    Explorer->>Root: Request RootCauseAnalysis { why, how, tree }
    Root-->>Dev: RootCauseAnalysis (confidence, businessImpact, technicalImpact)
    Dev->>FixUI: Request FixProposal generation
    FixUI-->>Dev: FixProposal { options: FixOption[], selectedOptionId }
    Note over FixUI: FixStatus: draft -> proposed -> in-review
    Dev->>Diff: Inspect FixDiff (unified diff, additions/deletions) per FixOption
    Dev->>FixUI: Select option, submit for approval
    FixUI-->>Dev: approval: ApprovalStatus.Pending
    actor Lead as Maintainer / Owner
    Lead->>FixUI: Approve or reject
    FixUI-->>Dev: FixStatus -> accepted (approval: Approved) or rejected
```

Routes: `/remediation/explorer`, `/remediation/root-cause`, `/remediation/fix`,
`/remediation/diff`, `/remediation/explanations` (per-audience AI explanations via
`ExplanationAudience`). Domain types: `RemediationFinding`, `RootCauseAnalysis`,
`FixProposal`, `FixOption`, `FixDiff` (`src/services/remediation/types.ts`).
`FixStatus` lifecycle: `draft -> proposed -> in-review -> accepted|rejected ->
applied`. Approval is tracked independently via `ApprovalStatus`
(`draft -> pending -> approved|rejected|expired`).

## 6. Verifying a fix

```mermaid
sequenceDiagram
    participant Apply as FixStatus: accepted
    participant Patch as PatchBundle
    participant Verify as /remediation/verification
    participant Regress as /remediation/regression

    Apply->>Patch: Generate PatchBundle { patch, branchName, pullRequestTitle/Body }
    Patch->>Verify: Open VerificationRun { findingId, steps: VerificationStep[] }
    Verify->>Verify: Each VerificationStep: pending -> running -> passed|failed
    Verify-->>Regress: On pass, request RegressionAnalysis (sideEffects, affectedModules)
    Regress-->>Verify: automationCoverage, suggestedTestCases
    Verify-->>Apply: VerificationOutcome: passed -> FixStatus becomes "applied"
    alt outcome is failed or needs-review
        Verify-->>Apply: VerificationOutcome.Failed / NeedsReview -> back to /remediation/fix
    end
```

Routes: `/remediation/verification`, `/remediation/regression`,
`/remediation/patch`, `/remediation/impact`. `VerificationOutcome`
(`src/services/remediation/types.ts`): `passed | failed | needs-review | running`.

## 7. Release gate evaluation and approval

```mermaid
flowchart TD
    A["/release/assessments: create ReleaseAssessment\nstatus: draft"] --> B["status: in-progress"]
    B --> C["Compute DimensionScore[] per ReleaseDimension\n(automation, security, performance, accessibility,\nseo, compliance, business-logic, ai-review, developer-review)"]
    C --> D["ReadinessScore.verdict:\nready | conditional | not-ready"]
    D --> E{"/release/gates: evaluate QualityGate[]"}
    E -->|"any blocking gate fails"| F["ReleaseStatus: blocked\n/release/blocking shows blockers"]
    E -->|"all required gates pass or overridden"| G["ReleaseStatus: awaiting-approval"]
    G --> H["/release/approvals: ApprovalRecord chain\nordered by role, required flag"]
    H -->|"all required approvals: approved"| I["ReleaseStatus: approved"]
    H -->|"any required approval: rejected"| F
    I --> J["/release/certificate: release certificate issued"]
    F --> K["Remediate blockers, re-run pipeline stage,\nreturn to C"]
```

Routes: `/release/assessments`, `/release/gates`, `/release/blocking`,
`/release/approvals`, `/release/score`, `/release/pipeline`, `/release/certificate`,
`/release/policies` (override policy configuration), `/release/history`
(historical `ReleaseAssessment` records), `/release/compare` (diff two
assessments). Types: `ReleaseAssessment`, `ReadinessScore`, `DimensionScore`,
`QualityGate` (`GateStatus`: `passed | warning | failed | pending | skipped |
overridden`), `PipelineStage` (`PipelineStageStatus`), `ApprovalRecord`
(all `src/services/release/types.ts`). `ReleaseStatus` lifecycle: `draft ->
in-progress -> (blocked | awaiting-approval) -> approved|rejected -> released ->
(optionally) rolled-back`.

## 8. Report generation and distribution

```mermaid
sequenceDiagram
    actor Any as Any authorized persona
    participant Cat as /reports (ReportCatalogueService)
    participant Gen as GeneratedReportService
    participant Sched as ScheduledReportService

    Any->>Cat: Browse ReportDefinition[] filtered by module/audience
    Any->>Gen: generate(reportId, format: ExportFormat)
    Gen-->>Any: GeneratedReport { status: "queued" }
    Gen->>Gen: status: queued -> generating -> ready | failed
    Any->>Gen: download(id) -> Blob
    opt Recurring distribution
        Any->>Sched: create ScheduledReportDraft { frequency, cron, recipients }
        Sched-->>Any: ScheduledReport { nextRunAt, enabled }
        Sched->>Gen: On schedule, generate() and email recipients
    end
```

Route: `/reports` (`src/routes/reports.tsx`), plus module-scoped report routes
`/automation/reports`, `/security/reports`, `/seo/reports`, `/release/reports`.
Types: `ReportDefinition`, `ScheduledReport`, `GeneratedReport`
(`src/services/reports/types.ts`). `ReportDefinition.audience` values —
`executive | developer | qa | security | compliance | client` — determine which
persona a given report template targets, aligning with `ExplanationAudience`
and `RemediationReportKind` used upstream in the AI Remediation Center.
