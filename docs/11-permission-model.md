# 11. Permission Model — RBAC, Tenancy and Approval Workflows

Source of truth: `src/shared/enums/index.ts` (`UserRole`, `Permission`),
`src/shared/constants/index.ts` (`ROLE_PERMISSIONS`),
`src/shared/contexts/platform-context.tsx` (`PlatformProvider`, `can()`), and
`src/shared/components/action-button.tsx` (`ActionButton`).

## 11.1 Roles

`UserRole` defines seven roles, ordered from broadest to narrowest access:

| Role | Value | Intent |
|---|---|---|
| Owner | `owner` | Full control, including destructive project deletion. |
| Admin | `admin` | Full operational control except project deletion. |
| Maintainer | `maintainer` | Runs and triages work, applies fixes, exports reports. |
| Engineer | `engineer` | Executes work and applies fixes on assigned scope. |
| Developer | `developer` | Executes work, reads security data, cannot apply fixes. |
| Auditor | `auditor` | Read-only plus audit trail access and report export. |
| Viewer | `viewer` | Read-only project and report access. |

## 11.2 Permission catalogue

`Permission` defines fifteen fine-grained permissions:

| Permission | Value | Domain |
|---|---|---|
| `ProjectRead` | `project:read` | Projects |
| `ProjectWrite` | `project:write` | Projects |
| `ProjectDelete` | `project:delete` | Projects |
| `ExecutionRun` | `execution:run` | Automation/scans |
| `ExecutionCancel` | `execution:cancel` | Automation/scans |
| `SecurityRead` | `security:read` | Security |
| `SecurityTriage` | `security:triage` | Security |
| `FixApply` | `fix:apply` | Remediation |
| `FixApprove` | `fix:approve` | Remediation |
| `ReportRead` | `report:read` | Reports |
| `ReportExport` | `report:export` | Reports |
| `TeamManage` | `team:manage` | Team |
| `SettingsManage` | `settings:manage` | Settings |
| `IntegrationManage` | `integration:manage` | Integrations |
| `AuditRead` | `audit:read` | Audit |

## 11.3 Role × permission matrix (`ROLE_PERMISSIONS`)

Exact matrix from `src/shared/constants/index.ts`. `X` = granted.

| Permission | Owner | Admin | Maintainer | Engineer | Developer | Auditor | Viewer |
|---|---|---|---|---|---|---|---|
| project:read | X | X | X | X | X | X | X |
| project:write | X | X | X | | | | |
| project:delete | X | | | | | | |
| execution:run | X | X | X | X | X | | |
| execution:cancel | X | X | X | | | | |
| security:read | X | X | X | X | X | X | |
| security:triage | X | X | X | | | | |
| fix:apply | X | X | X | X | | | |
| fix:approve | X | X | | | | | |
| report:read | X | X | X | X | X | X | X |
| report:export | X | X | X | | | X | |
| team:manage | X | X | | | | | |
| settings:manage | X | X | | | | | |
| integration:manage | X | X | | | | | |
| audit:read | X | X | | | | X | |

Notes derived directly from the constant:
- `Owner` = `Object.values(Permission)` — every permission, including
  `ProjectDelete`, which is unique to Owner.
- `Admin` = every permission except `ProjectDelete`.
- All other roles are explicit allow-lists; anything not listed is denied.
- `FixApprove` is granted only to `Owner` and `Admin` — it is intentionally
  disjoint from `FixApply`, enforcing that the broad implementer population
  (Maintainer/Engineer, who hold `FixApply`) cannot self-approve fixes; see
  §11.5.

## 11.4 Tenant and workspace isolation

- `PlatformProvider` (`src/shared/contexts/platform-context.tsx`) injects
  `organizationName` (tenant) and `workspaceName` (workspace) alongside
  `role` and derives `permissions` once per render via
  `ROLE_PERMISSIONS[role]`.
- Every domain event in `docs/10-event-catalog.md` carries `tenantId` and
  `workspaceId` on its envelope; every read/write path server-side must
  filter by both. Cross-tenant reads (even by Owner/Admin) are forbidden —
  role determines *what* a principal can do, tenancy determines *where*;
  neither substitutes for the other.
- Frontend query layers (`src/features/*/queries.ts`) never take a tenant
  parameter explicitly because the current mock services are
  process-local and single-tenant; when backed by a real API, the tenant and
  workspace context must be injected as request-scoped headers/claims by the
  HTTP client, not as a caller-supplied query parameter, to prevent a
  compromised frontend from spoofing another tenant.
- Service-level enforcement expectations: the backend must independently
  authorize every command using the caller's verified role and tenant claim
  from the identity token — never trust a `tenantId`/`workspaceId` supplied
  in a request body.

## 11.5 Approval workflows and separation of duties

| Workflow | Required permission to initiate | Required permission to approve | Separation-of-duties rule |
|---|---|---|---|
| Fix approval | `FixApply` (generate/propose, `FixWorkspaceService.generate`/`decide("request-review")`) | `FixApprove` | The user who proposed or requested review of a `FixProposal` cannot be the same user who transitions its `ApprovalStatus` to `Approved`. |
| Release approval | `ExecutionRun`/`FixApply` scope produces the release candidate | `FixApprove` equivalent at release scope (Owner/Admin only, per `release.approved.v1`) | The engineer who authored the last applied fix in the release cannot approve `release.approved.v1` for that release. |
| Settings change approval | `SettingsManage` | `SettingsManage` held by a second Owner/Admin for sensitive settings (e.g., AI auto-fix policies in `RemediationSettings.aiPolicies`) | For settings marked sensitive (auto-apply thresholds, approval-rule changes), the requester's `settings.changed.v1` must reference a distinct `approvalId` authored by another `SettingsManage` holder. |

Backing model: `RemediationSettings.approvalRules` in
`src/services/remediation/types.ts` (`minApprovers`,
`securityApprovalRequired`, `approverRoles`) and `reviewPolicies`
(`allowSelfApproval`, defaulting to false in policy, `escalateAfterHours`)
formalize this: self-approval must be rejected server-side even if
`allowSelfApproval` is misconfigured client-side.

## 11.6 Delegation and elevation

- No permanent permission delegation exists in the current model; access is
  strictly role-derived via `ROLE_PERMISSIONS`.
- Temporary elevation (e.g., an Engineer needing one-time `FixApprove`) must
  be modeled as a time-boxed role assignment change
  (`team.member.role_changed.v1`) with an expiry, recorded to
  `audit.event.recorded.v1`, and reverted automatically — never as an
  in-session permission override, since `PlatformContextValue.permissions`
  is derived once per role and is not designed to hold ad hoc grants.
- Any elevation must itself go through the settings-change approval
  workflow in §11.5 to preserve separation of duties.

## 11.7 Route → required permission mapping

Based on `src/routes/*` route groups and the feature/service each route
renders.

| Route path | Required permission | Notes |
|---|---|---|
| `/` (home) | `ProjectRead` | Mission control / suggested actions. |
| `/projects` | `ProjectRead` | List and onboarding wizard. |
| `/projects/:id` | `ProjectRead` | Detail; write actions inside require `ProjectWrite`. |
| `/security/scans` | `SecurityRead` | Launching a scan additionally requires `ExecutionRun`. |
| `/security/*` (domain checks, assets, compliance, evidence, policies) | `SecurityRead` | Triage actions require `SecurityTriage`. |
| `/remediation/*` (findings, fix workspace, root cause, diff) | `SecurityRead` | Generating/applying a fix requires `FixApply`; approving requires `FixApprove`. |
| `/automation/*` (runs, queue) | `ExecutionRun` | Cancelling a run requires `ExecutionCancel`. |
| `/seo/*` (audits, tasks, vitals, accessibility) | `ProjectRead` | Read-only surfaces; task assignment mutations follow `ProjectWrite`. |
| `/release/*` | `ReportRead` | Gate approval action requires `FixApprove`-equivalent (Owner/Admin). |
| `/reports` | `ReportRead` | Export action requires `ReportExport`. |
| `/team` | `TeamManage` | Invite/role-change mutations; list view may be visible to Admin/Owner only. |
| `/settings` | `SettingsManage` | Includes integration configuration; `integration:manage` gates connector CRUD. |
| Audit log view (within security/reports) | `AuditRead` | Auditor, Admin, Owner only. |

## 11.8 Destructive/mutating action → permission and confirmation mapping

Enforced in the UI via the `permission` and `confirm` props of `ActionButton`
(`src/shared/components/action-button.tsx`).

| Action | Required permission | Confirmation dialog required |
|---|---|---|
| Delete project | `ProjectDelete` | Yes, destructive styling (`confirm.destructive: true`) |
| Save/update project settings | `ProjectWrite` | No |
| Start scan / mission / automation run | `ExecutionRun` | No (idempotent launch, surfaced via job progress) |
| Cancel running execution | `ExecutionCancel` | Yes |
| Triage / change finding status | `SecurityTriage` | No |
| Suppress a finding | `SecurityTriage` | Yes (creates a compliance exception) |
| Generate a fix proposal | `FixApply` | No |
| Apply a fix | `FixApply` | Yes, destructive styling (modifies source) |
| Approve a fix | `FixApprove` | Yes |
| Reject a fix | `FixApprove` | No (non-destructive to code, but recorded) |
| Approve a release | `FixApprove` (release-scope) | Yes, destructive styling |
| Block/hold a release | `FixApprove` (release-scope) | Yes |
| Export a report | `ReportExport` | No |
| Invite team member | `TeamManage` | No |
| Change a member's role | `TeamManage` | Yes |
| Remove a team member | `TeamManage` | Yes, destructive styling |
| Change platform/integration settings | `SettingsManage` | Yes for sensitive settings (auto-fix thresholds, approval rules) |
| Disconnect an integration | `IntegrationManage` | Yes, destructive styling |

## 11.9 Frontend enforcement points

- **`PlatformProvider.can(permission)`** (`platform-context.tsx`) is the
  single source of truth the UI consults; it derives `permissions` from
  `ROLE_PERMISSIONS[role]` and exposes a pure `includes` check.
- **`ActionButton` `permission` prop** (`action-button.tsx`) is the sole
  mutating-action primitive in the app: when `platform.can(permission)` is
  `false`, the button is disabled and wrapped in a tooltip explaining the
  denial; when a `confirm` config is present, destructive/sensitive actions
  are gated behind an `AlertDialog` before `onAction` ever runs.
- **`usePlatformOptional`** allows components rendered outside a provider
  (e.g., isolated previews) to treat all actions as allowed-by-default,
  which is safe only because it is a UI-only decision, never a security
  boundary.

## 11.10 Frontend checks are advisory only

Every `can()` check and every `permission` prop on `ActionButton` is a
**UI convenience**, not a security control. The frontend has no ability to
verify a role assertion; `role` is injected as a prop today and, once wired
to a real session, will come from a signed token the frontend cannot alter
but also must not be trusted blindly by the backend without independent
verification. **The backend must re-enforce every permission and tenancy
check in §11.3, §11.4, §11.7 and §11.8 on every command and query,
independent of what the client sends or renders.** A disabled button or a
hidden route is a UX affordance, not an authorization boundary.
