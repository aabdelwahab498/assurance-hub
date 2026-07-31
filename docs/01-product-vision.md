# 01 — Product Vision

## Problem

Engineering organizations run test automation, security scanning, SEO/technical
health checks, and release governance in disconnected tools: a test management
system, a SAST/DAST scanner, an SEO crawler, a spreadsheet of release checklists,
and a ticketing system to track fixes. Findings live in silos, triage is manual,
remediation guidance is generic, and "is this release safe to ship" is answered
by assembling screenshots from five dashboards. Nothing connects a security
finding to the pull request that fixes it, or a failing automation run to the
release gate it should block.

The AI Software Assurance Platform exists to close that loop: one workspace where
a finding — regardless of whether it originated from an automation run, a
security scan, an SEO audit, or a manual report — flows through a single
triage → AI analysis → fix → verification → release-gate lifecycle, with an AI
copilot (`src/features/home`) acting as the entry point that routes users to the
right module for the job at hand.

## Target personas

Personas are grounded in the `UserRole` enum defined in `src/shared/enums/index.ts`
(`Owner`, `Admin`, `Maintainer`, `Engineer`, `Developer`, `Auditor`, `Viewer`),
extended with the module-facing personas already modeled in the Home service
(`HomePersona` in `src/services/home/types.ts`: `"new" | "returning" | "developer" |
"qa" | "security" | "executive" | "admin"`) and the audience taxonomy used by the
Remediation and Reports domains (`ExplanationAudience` in
`src/services/remediation/types.ts`; `audience` field on `ReportDefinition` in
`src/services/reports/types.ts`).

| Persona | UserRole mapping | Primary modules | Representative permissions (`Permission` enum) |
|---|---|---|---|
| Owner / Account Admin | `UserRole.Owner`, `UserRole.Admin` | Team, Settings, Release Readiness, Reports | `TeamManage`, `SettingsManage`, `IntegrationManage`, `FixApprove` |
| Release / QA Lead (Maintainer) | `UserRole.Maintainer` | Release Readiness, Automation, Quality | `ExecutionRun`, `ExecutionCancel`, `FixApprove`, `ProjectWrite` |
| QA Engineer | `UserRole.Engineer` | Automation, Quality, Remediation | `ExecutionRun`, `ProjectRead`, `ReportRead` |
| Developer | `UserRole.Developer` | Remediation, AI Security & Fix Center, Projects | `FixApply`, `ProjectRead`, `ProjectWrite` |
| Security Analyst | `UserRole.Engineer` acting in the Security module | Security, AI Security & Fix Center | `SecurityRead`, `SecurityTriage`, `FixApply` |
| Auditor | `UserRole.Auditor` | Release Readiness (evidence, compliance), Reports | `AuditRead`, `ReportRead`, `SecurityRead` (read-only) |
| Viewer | `UserRole.Viewer` | Dashboard, Reports (read-only) | `ProjectRead`, `ReportRead` |

The `HomePersona` union additionally distinguishes an `"executive"` reader (consumes
`ExecutiveArtifactKind` outputs from `src/services/ai-security/types.ts` and
`RemediationReportKind.Executive`) who is functionally an Owner/Auditor viewing
synthesized reports rather than raw findings, and a `"new"` first-run state used by
the Home copilot to drive onboarding prompts (`QuickPrompt`, `MissionCard`).

## Value proposition

1. **One system of record for assurance.** A `Finding` (security), a
   `RemediationFinding` (cross-module — see `SourceModule` enum in
   `src/services/remediation/types.ts` covering Automation, Security, SEO,
   Performance, Accessibility, Business, Code Quality, AI Security, Backend
   Analysis) and a `Vulnerability` all converge into the same remediation and
   release-gate workflow instead of living in separate tools.
2. **AI-assisted triage and fix generation, not just detection.** The AI
   Security Intelligence domain (`src/services/ai-security/types.ts`) models
   root-cause analysis, threat modeling, attack-chain reconstruction, and
   confidence-scored recommendations (`ConfidenceBand`) as first-class objects,
   and the Remediation domain (`src/services/remediation/types.ts`) models a
   `FixProposal` with multiple `FixOption`s, diffs (`FixDiff`), and a
   `PatchBundle` ready to open as a pull request — the platform proposes the fix,
   not just the problem.
3. **Release readiness as a computed, auditable score**, not a checklist in a
   spreadadsheet. `src/services/release/types.ts` defines a weighted
   `ReadinessScore` across `ReleaseDimension`s (Automation, Security,
   Performance, Accessibility, SEO, Compliance, Business Logic, AI Review,
   Developer Review), enforced by blocking `QualityGate`s and a multi-role
   `ApprovalRecord` chain.
4. **Everything is reportable and exportable to the audience that needs it.**
   `src/services/reports/types.ts` ties every module's data to `ReportDefinition`s
   scoped by `audience` (executive, developer, qa, security, compliance, client)
   and format (`ExportFormat`: csv, json, pdf, xlsx, html, sarif, junit).
5. **An AI copilot front door.** `src/features/home` is not a marketing splash
   screen; it is a guidance surface (`HomeSignal`, `MissionCard`,
   `HomeRecommendation`, `QuickPrompt`) that reads platform state and routes users
   into the correct module deep-link, reducing the "which tool do I open" tax that
   fragmented toolchains impose.

## Competitive positioning

The platform occupies the intersection of four categories that are normally
separate purchases: test management/automation platforms (e.g., TestRail,
BrowserStack, Playwright dashboards), application security posture/DAST-SAST
platforms (e.g., Snyk, Veracode), SEO/technical health crawlers (e.g., Screaming
Frog, Ahrefs Site Audit), and release-governance/change-management tooling
(internal spreadsheets, ServiceNow change records). Its differentiation is not
depth in any single category on day one, but the unified data model
(`docs/04-domain-model.md`) that lets a single finding travel from detection to
verified fix to release-gate evidence without manual hand-off, plus AI-generated
explanations tailored per audience (`ExplanationAudience`,
`DeveloperArtifactKind`, `ExecutiveArtifactKind`).

## Product principles

- **Findings are the atomic unit of work.** Every module (Automation, Security,
  SEO, AI Security) emits findings into the same remediation and release-gate
  surfaces; no module is allowed to keep its issues in a private silo.
- **Reference by ID, never by embedding.** Cross-aggregate links (a `Vulnerability.projectId`,
  a `FixProposal.findingId`, a `QualityGate.assessmentId`) are always IDs, enforced
  throughout `src/shared/types/domain.ts` and every `src/services/*/types.ts`
  file, so aggregates can be independently paginated, cached, and eventually
  served by independent backend services.
- **Every service is an interface before it is an implementation.** Files are
  explicitly annotated "INTERFACES ONLY" (see the header comments in
  `src/services/security/types.ts`, `src/services/remediation/types.ts`,
  `src/services/release/types.ts`, `src/services/ai-security/types.ts`) so the
  UI is provably decoupled from the in-memory adapters.
- **Enums are centralized and string-serializable.** `src/shared/enums/index.ts`
  states this explicitly: enums are `as const` objects with derived union types
  "so they serialize cleanly over the wire (ASP.NET Core string enums)."
  Feature code must never redeclare an enum locally.
- **Roles and permissions are explicit, not implied by navigation.** `UserRole`
  and `Permission` are distinct enums; a role does not hard-code a fixed
  permission set in the UI layer, allowing the future API to compose permissions
  per tenant policy.
- **AI output is always explainable and attributable to a confidence level.**
  `ConfidenceBand`, `FixOption.confidence`, `RootCauseAnalysis.confidence`, and
  `Vulnerability.epss`/`cvssScore` are all first-class fields — the platform never
  presents an AI verdict without a quantified confidence signal alongside it.

## Non-goals

- The platform does not itself execute test runners, security scanners, or
  crawlers from the browser; `RunnerEngine` and `SecurityDomain` model
  integrations the backend orchestrates, and code comments explicitly note "No
  runner is invoked from the client" (`src/services/automation/types.ts`).
- The platform is not a general-purpose issue tracker or project management
  tool; `Issue` and `RemediationTask` exist only to represent assurance work
  items, not arbitrary backlog items, and there is no roadmap/sprint-planning
  surface outside `RoadmapPhase` (remediation sequencing).
- The current frontend does not implement authentication, authorization
  enforcement, or multi-tenant data isolation at runtime — those are backend
  responsibilities; `src/services/authService.ts` and the `Permission`/`UserRole`
  enums define the contract, not the enforcement.
- The platform does not aim to replace source control, CI/CD orchestration, or
  cloud infrastructure management; it observes and gates them (`Repository`,
  `RepositoryBranch`, `Environment`, `PipelineStage` are read/reference models,
  not control planes).
- This documentation set does not cover a public marketing site, billing, or
  plan management beyond the `Organization.plan` field already modeled in
  `src/shared/types/domain.ts`.
