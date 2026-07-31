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
