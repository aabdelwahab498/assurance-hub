/**
 * Deterministic Platform Settings reference dataset.
 */
import type { Integration, AuditLog } from "@/shared/types";
import type { ApiKey, NotificationMatrixEntry, OrganizationProfile, PreferencesSettings } from "./types";

const NOW = Date.UTC(2026, 6, 31, 9, 0, 0);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry(20261001);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const iso = (daysAgo: number, hours = 0) => new Date(NOW - daysAgo * 86400000 - hours * 3600000).toISOString();

export const organizationProfile: OrganizationProfile = {
  name: "Contoso Digital",
  slug: "contoso-digital",
  supportEmail: "support@contoso.com",
  website: "https://contoso.com",
  timezone: "Europe/Stockholm",
  region: "EU West",
  description: "Enterprise software assurance platform for commerce, ledger and internal systems.",
};

export const preferences: PreferencesSettings = {
  theme: "dark",
  density: "comfortable",
  language: "en-US",
  weekStartsOn: "monday",
};

const notificationEvents: { event: string; label: string }[] = [
  { event: "release.blocked", label: "Release blocked" },
  { event: "release.approved", label: "Release approved" },
  { event: "execution.failed", label: "Suite execution failed" },
  { event: "security.critical-finding", label: "Critical security finding" },
  { event: "quality.gate-failed", label: "Quality gate failed" },
  { event: "team.invitation-accepted", label: "Invitation accepted" },
  { event: "report.ready", label: "Report generated" },
  { event: "integration.disconnected", label: "Integration disconnected" },
];

export const notificationMatrix: NotificationMatrixEntry[] = notificationEvents.map(({ event, label }) => ({
  event,
  label,
  channels: {
    email: true,
    "in-app": true,
    slack: event.includes("critical") || event.includes("blocked"),
    webhook: false,
  },
}));

export const integrations: Integration[] = [
  { id: "int-github", name: "GitHub", provider: "github", category: "scm", connected: true, accountLabel: "contoso-digital", scopes: ["repo", "workflow"], lastSyncAt: iso(0, 2), health: "healthy", createdAt: iso(400), updatedAt: iso(0, 2) },
  { id: "int-gitlab", name: "GitLab", provider: "gitlab", category: "scm", connected: false, scopes: [], health: "healthy", createdAt: iso(400), updatedAt: iso(120) },
  { id: "int-jenkins", name: "Jenkins", provider: "jenkins", category: "ci", connected: true, accountLabel: "ci.contoso.com", scopes: ["build", "deploy"], lastSyncAt: iso(1), health: "degraded", createdAt: iso(300), updatedAt: iso(1) },
  { id: "int-jira", name: "Jira", provider: "jira", category: "issue-tracker", connected: true, accountLabel: "CONTOSO", scopes: ["issues:write"], lastSyncAt: iso(0, 6), health: "healthy", createdAt: iso(300), updatedAt: iso(0, 6) },
  { id: "int-slack", name: "Slack", provider: "slack", category: "messaging", connected: true, accountLabel: "#platform-alerts", scopes: ["chat:write"], lastSyncAt: iso(0, 1), health: "healthy", createdAt: iso(250), updatedAt: iso(0, 1) },
  { id: "int-teams", name: "Microsoft Teams", provider: "teams", category: "messaging", connected: false, scopes: [], health: "healthy", createdAt: iso(250), updatedAt: iso(200) },
  { id: "int-aws", name: "AWS", provider: "aws", category: "cloud", connected: true, accountLabel: "prod-eu-1", scopes: ["read", "deploy"], lastSyncAt: iso(0, 3), health: "healthy", createdAt: iso(500), updatedAt: iso(0, 3) },
  { id: "int-datadog", name: "Datadog", provider: "datadog", category: "observability", connected: false, scopes: [], health: "error", createdAt: iso(180), updatedAt: iso(90) },
  { id: "int-okta", name: "Okta", provider: "okta", category: "identity", connected: true, accountLabel: "contoso.okta.com", scopes: ["sso"], lastSyncAt: iso(0, 12), health: "healthy", createdAt: iso(600), updatedAt: iso(0, 12) },
];

export const apiKeys: ApiKey[] = [
  { id: "key-001", name: "CI Pipeline", prefix: "sk_live_4f2a", scopes: ["report:export", "execution:run"], createdAt: iso(200), lastUsedAt: iso(0, 4), revoked: false },
  { id: "key-002", name: "Reporting Bot", prefix: "sk_live_91cd", scopes: ["report:read"], createdAt: iso(140), lastUsedAt: iso(2), revoked: false },
  { id: "key-003", name: "Legacy Integration", prefix: "sk_live_08ab", scopes: ["project:read"], createdAt: iso(400), lastUsedAt: iso(60), revoked: true },
];

const actors = ["A. Rahman", "L. Okafor", "M. Dvorak", "S. Iyer", "System"];
const auditActions = ["updated organization profile", "created API key", "revoked API key", "connected integration", "disconnected integration", "changed member role", "removed team member", "updated notification settings", "signed in", "exported report"];
const entityTypes = ["organization", "api-key", "integration", "team-member", "notification", "session", "report"];

export const auditLog: AuditLog[] = Array.from({ length: 60 }, (_, i) => ({
  id: `audit-${String(900 - i).padStart(4, "0")}`,
  actorId: `usr-${(i % 12) + 1}`,
  actorName: pick(actors),
  action: pick(auditActions),
  entityType: pick(entityTypes),
  entityId: `ent-${i}`,
  ipAddress: `10.${(i * 7) % 255}.${(i * 3) % 255}.${(i * 11) % 255}`,
  userAgent: pick(["Chrome/126.0", "Safari/17.4", "Edge/126.0", "Firefox/127.0"]),
  outcome: i % 13 === 0 ? "failure" : "success",
  createdAt: iso(i, (i * 3) % 24),
}));

/* -------------------------------------------------- control plane & governance */
import type {
  ApprovalRequest,
  BackupRecord,
  FeatureFlagSetting,
  SecuritySettings,
  SubscriptionPlan,
  Tenant,
  UsageQuota,
} from "./types";

export const securitySettings: SecuritySettings = {
  ssoEnforced: true,
  mfaRequired: true,
  passwordMinLength: 12,
  sessionTimeoutMinutes: 60,
  ipAllowlist: ["10.0.0.0/8", "203.0.113.42"],
  auditRetentionDays: 365,
};

export const subscriptionPlan: SubscriptionPlan = {
  tier: "business",
  status: "active",
  seats: 120,
  seatsUsed: 94,
  pricePerSeat: 39,
  billingCycle: "annual",
  renewsAt: iso(-210),
  trialEndsAt: undefined,
};

export const usageQuotas: UsageQuota[] = [
  { id: "quota-executions", metric: "executions", label: "Monthly test executions", used: 84200, limit: 120000, unit: "runs" },
  { id: "quota-storage", metric: "storage", label: "Artifact storage", used: 412, limit: 1000, unit: "GB" },
  { id: "quota-seats", metric: "seats", label: "Licensed seats", used: 94, limit: 120, unit: "seats" },
  { id: "quota-integrations", metric: "integrations", label: "Active integrations", used: 6, limit: 15, unit: "connections" },
  { id: "quota-api-calls", metric: "api-calls", label: "API calls / day", used: 38500, limit: 50000, unit: "calls" },
];

export const featureFlags: FeatureFlagSetting[] = [
  { id: "flag-ai-fix", key: "ai.auto-fix", label: "AI auto-fix suggestions", description: "Enable AI-generated remediation patches on security findings.", enabled: true, rolloutPercent: 100, audience: "all" },
  { id: "flag-visual-diff", key: "release.visual-diff", label: "Visual regression diffing", description: "Pixel-level UI diffing on release evidence.", enabled: true, rolloutPercent: 60, audience: "beta" },
  { id: "flag-predictive", key: "quality.predictive-risk", label: "Predictive risk scoring", description: "Machine-learning risk projections on the readiness score.", enabled: false, rolloutPercent: 10, audience: "internal" },
  { id: "flag-new-nav", key: "platform.new-navigation", label: "Redesigned navigation shell", description: "Rolls out the updated left navigation and command palette.", enabled: true, rolloutPercent: 100, audience: "all" },
  { id: "flag-cost-insights", key: "reports.cost-insights", label: "Cost insight reports", description: "Adds infra cost attribution to executive reports.", enabled: false, rolloutPercent: 0, audience: "internal" },
];

export const tenants: Tenant[] = [
  { id: "ten-001", name: "Contoso Digital (Primary)", region: "EU West", plan: "business", status: "active", usersCount: 94, createdAt: iso(600) },
  { id: "ten-002", name: "Contoso Sandbox", region: "EU West", plan: "team", status: "active", usersCount: 12, createdAt: iso(410) },
  { id: "ten-003", name: "Contoso APAC", region: "AP Southeast", plan: "business", status: "provisioning", usersCount: 3, createdAt: iso(5) },
  { id: "ten-004", name: "Contoso Legacy", region: "US East", plan: "trial", status: "suspended", usersCount: 8, createdAt: iso(720) },
];

export const backups: BackupRecord[] = [
  { id: "bkp-1001", label: "Nightly automated backup", status: "completed", sizeBytes: 2_640_000_000, createdAt: iso(1), completedAt: iso(1, -6), triggeredBy: "System" },
  { id: "bkp-1000", label: "Pre-migration snapshot", status: "completed", sizeBytes: 2_510_000_000, createdAt: iso(8), completedAt: iso(8, -6), triggeredBy: "A. Rahman" },
  { id: "bkp-0999", label: "Weekly archive", status: "completed", sizeBytes: 2_480_000_000, createdAt: iso(15), completedAt: iso(15, -6), triggeredBy: "System" },
  { id: "bkp-0998", label: "Compliance export", status: "failed", createdAt: iso(22), triggeredBy: "M. Dvorak" },
];

export const approvalRequests: ApprovalRequest[] = [
  { id: "apr-401", area: "Security & Access", summary: "Enforce MFA for all workspace members", requestedBy: "L. Okafor", requestedAt: iso(1), status: "pending" },
  { id: "apr-402", area: "SaaS Control Plane", summary: "Increase monthly execution quota to 150,000", requestedBy: "S. Iyer", requestedAt: iso(2), status: "pending" },
  { id: "apr-403", area: "Integrations", summary: "Connect Datadog with production write scope", requestedBy: "M. Dvorak", requestedAt: iso(3), status: "pending" },
  { id: "apr-404", area: "Organization", summary: "Rename organization to 'Contoso Digital Group'", requestedBy: "A. Rahman", requestedAt: iso(6), status: "approved", reviewedBy: "You", reviewedAt: iso(5), reason: "Legal entity name confirmed." },
  { id: "apr-405", area: "API Keys", summary: "Grant 'execution:run' scope to Reporting Bot key", requestedBy: "System", requestedAt: iso(9), status: "rejected", reviewedBy: "You", reviewedAt: iso(8), reason: "Excess scope for read-only integration." },
];
