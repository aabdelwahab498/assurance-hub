# 03 — User Journeys

Journeys map each persona (see `docs/01-product-vision.md`) to concrete route
paths, verified against `src/routes`.

## Owner / Admin

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Land on copilot home, review signals | `/` | Home/Copilot |
| 2 | Review portfolio health | `/dashboard` | Dashboard |
| 3 | Connect a new repository | `/projects` | Projects |
| 4 | Invite team members, assign roles | `/team` | Team |
| 5 | Configure integrations, notification prefs | `/settings` | Settings |
| 6 | Review release approval queue | `/release/approvals` | Release Readiness |
| 7 | Approve or reject a release | `/release/approvals` -> `/release/certificate` | Release Readiness |
| 8 | Distribute executive report | `/reports` | Reports |

## QA Engineer

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Open automation home | `/automation` (`/automation/index.tsx`) | Automation |
| 2 | Author/maintain test cases | `/automation/cases` | Automation |
| 3 | Group cases into suites | `/automation/suites` | Automation |
| 4 | Build/select a run plan | `/automation/plans` | Automation |
| 5 | Configure environments, browsers, devices | `/automation/environments`, `/automation/browsers`, `/automation/devices` | Automation |
| 6 | Launch run, watch queue | `/automation/queue` | Automation |
| 7 | Inspect a specific run | `/automation/runs.$runId` | Automation |
| 8 | Review artifacts (screenshots, video, HAR) | `/automation/artifacts` | Automation |
| 9 | Review AI-suggested new test cases | `/automation/suggestions`, `/automation/ai-generator` | Automation |
| 10 | Export run report | `/automation/reports` | Automation |
| 11 | Check overall quality posture | `/quality` | Quality |

## Security Analyst

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Review asset inventory | `/security/assets` | Security |
| 2 | Review attack surface | `/security/attack-surface` | Security |
| 3 | Configure and launch a scan | `/security/scans` | Security |
| 4 | Triage vulnerability queue | `/security/vulnerabilities.index` | Security |
| 5 | Investigate a specific finding | `/security/vulnerabilities.$findingId` | Security |
| 6 | Inspect domain-specific findings (deps, secrets, config, cloud, containers, network, web, api, auth[nz]) | `/security/dependencies`, `/security/secrets`, `/security/configuration`, `/security/cloud`, `/security/containers`, `/security/network`, `/security/web`, `/security/api`, `/security/authentication`, `/security/authorization` | Security |
| 7 | Check compliance posture | `/security/compliance` | Security |
| 8 | Enforce/adjust policies | `/security/policies` | Security |
| 9 | File a risk-acceptance exception | `/security/exceptions` | Security |
| 10 | Collect evidence for audit | `/security/evidence` | Security |
| 11 | Hand off to remediation | `/remediation/findings` | Remediation |
| 12 | Escalate to AI investigation | `/ai-analysis` | AI Security & Fix Center |
| 13 | Export findings report | `/security/reports` | Security |

## Developer

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Check assigned findings | `/remediation/findings` | Remediation |
| 2 | Explore a finding's context | `/remediation/explorer` | Remediation |
| 3 | Review root cause | `/remediation/root-cause` | Remediation |
| 4 | Review related findings | `/remediation/related` | Remediation |
| 5 | Assess risk/impact | `/remediation/risk`, `/remediation/impact` | Remediation |
| 6 | Trigger/inspect AI fix | `/remediation/fix`, `/fix-center` | Remediation / AI Security & Fix Center |
| 7 | Review generated diff/patch | `/remediation/diff`, `/remediation/patch` | Remediation |
| 8 | Read source context | `/remediation/source` | Remediation |
| 9 | Run verification | `/remediation/verification` | Remediation |
| 10 | Check regression impact | `/remediation/regression` | Remediation |
| 11 | Read plain-language explanation | `/remediation/explanations` | Remediation |
| 12 | Track personal fix roadmap | `/remediation/roadmap` | Remediation |

## Auditor

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Review compliance frameworks | `/security/compliance` | Security |
| 2 | Review release compliance status | `/release/compliance` | Release Readiness |
| 3 | Inspect release evidence trail | `/release/evidence` | Release Readiness |
| 4 | Review risk register | `/release/risks` | Release Readiness |
| 5 | Review approval history | `/release/approvals`, `/release/history` | Release Readiness |
| 6 | Compare releases over time | `/release/compare` | Release Readiness |
| 7 | Pull compliance/audit report | `/reports` | Reports |

## Viewer

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Review portfolio dashboard | `/dashboard` | Dashboard |
| 2 | Browse project list (read-only) | `/projects` | Projects |
| 3 | Browse a project's summary | `/projects/$projectId` | Projects |
| 4 | Read published reports | `/reports` | Reports |
| 5 | Check release readiness score | `/release` (`/release/index.tsx`), `/release/score` | Release Readiness |

## SEO practitioner (cross-cutting, typically Developer or Maintainer)

| Step | Action | Route | Module |
|---|---|---|---|
| 1 | Open SEO overview | `/seo` (`/seo/index.tsx`) | SEO |
| 2 | Run/schedule an audit | `/seo/audits` | SEO |
| 3 | Review crawlability/indexability | `/seo/crawlability`, `/seo/indexability` | SEO |
| 4 | Review technical/schema/accessibility health | `/seo/technical`, `/seo/schema`, `/seo/accessibility` | SEO |
| 5 | Review content, linking, media | `/seo/content`, `/seo/linking`, `/seo/media` | SEO |
| 6 | Review Core Web Vitals/performance | `/seo/vitals`, `/seo/performance` | SEO |
| 7 | Review AI-readiness and competitors | `/seo/ai-readiness`, `/seo/competitors` | SEO |
| 8 | Track trends and visibility | `/seo/trends`, `/seo/visibility` | SEO |
| 9 | Act on AI advisor suggestions and tasks | `/seo/advisor`, `/seo/tasks` | SEO |
| 10 | Export SEO report | `/seo/reports` | SEO |
