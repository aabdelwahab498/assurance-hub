import type { ActivityItem, Project, SystemHealthComponent, TimeSeriesPoint } from "./types";

/** Deterministic reference dataset used by the local service adapters. */

const days = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(2026, 6, 30) - (n - 1 - i) * 86400000);
    return d.toISOString().slice(0, 10);
  });

const seededSeries = (n: number, base: number, amp: number, seed: number) =>
  Array.from({ length: n }, (_, i) =>
    Math.max(0, Math.round(base + Math.sin((i + seed) / 2.4) * amp + ((i * 7 + seed) % 5))),
  );

export function buildSeries(
  n: number,
  config: { key: string; base: number; amp: number; seed: number }[],
): TimeSeriesPoint[] {
  const labels = days(n);
  const values = config.map((c) => seededSeries(n, c.base, c.amp, c.seed));
  return labels.map((date, i) => {
    const point: TimeSeriesPoint = { date };
    config.forEach((c, ci) => {
      point[c.key] = values[ci][i];
    });
    return point;
  });
}

export const projects: Project[] = [
  {
    id: "prj-atlas-api",
    name: "Atlas Payments API",
    key: "ATLAS",
    description: "Core payment orchestration service handling settlement and ledger flows.",
    provider: "github",
    repositoryUrl: "https://github.com/northwind/atlas-payments-api",
    defaultBranch: "main",
    branches: ["main", "release/2026.7", "feat/idempotency", "hotfix/psp-timeout"],
    languages: [
      { name: "C#", percentage: 71 },
      { name: "SQL", percentage: 18 },
      { name: "Bicep", percentage: 11 },
    ],
    framework: "ASP.NET Core 9",
    environment: "production",
    pipeline: {
      provider: "GitHub Actions",
      status: "passing",
      lastRunAt: "2026-07-30T17:42:00Z",
      durationSeconds: 512,
    },
    tags: ["pci-dss", "tier-0", "payments"],
    members: [
      { id: "u1", name: "Dana Whitfield", email: "dana@northwind.io", role: "owner" },
      { id: "u2", name: "Omar Haddad", email: "omar@northwind.io", role: "maintainer" },
      { id: "u3", name: "Rita Kovac", email: "rita@northwind.io", role: "developer" },
    ],
    qualityScore: 87,
    securityScore: 74,
    coverage: 81.4,
    openVulnerabilities: { critical: 2, high: 7, medium: 19, low: 34 },
    lastScanAt: "2026-07-30T18:05:00Z",
    status: "active",
  },
  {
    id: "prj-nimbus-web",
    name: "Nimbus Console",
    key: "NIMBUS",
    description: "Customer-facing operations console and admin surface.",
    provider: "gitlab",
    repositoryUrl: "https://gitlab.com/northwind/nimbus-console",
    defaultBranch: "main",
    branches: ["main", "next", "feat/rbac-v2"],
    languages: [
      { name: "TypeScript", percentage: 82 },
      { name: "CSS", percentage: 12 },
      { name: "Shell", percentage: 6 },
    ],
    framework: "React 19 + Vite",
    environment: "production",
    pipeline: {
      provider: "GitLab CI",
      status: "running",
      lastRunAt: "2026-07-30T19:58:00Z",
      durationSeconds: 244,
    },
    tags: ["frontend", "tier-1"],
    members: [
      { id: "u4", name: "Ines Duarte", email: "ines@northwind.io", role: "owner" },
      { id: "u5", name: "Jae-won Park", email: "jae@northwind.io", role: "developer" },
    ],
    qualityScore: 92,
    securityScore: 88,
    coverage: 74.2,
    openVulnerabilities: { critical: 0, high: 3, medium: 11, low: 22 },
    lastScanAt: "2026-07-30T19:12:00Z",
    status: "scanning",
  },
  {
    id: "prj-vault-idp",
    name: "Vault Identity Provider",
    key: "VAULT",
    description: "OIDC identity provider, token issuance and session governance.",
    provider: "azure-devops",
    repositoryUrl: "https://dev.azure.com/northwind/vault-idp",
    defaultBranch: "trunk",
    branches: ["trunk", "release/6.2"],
    languages: [
      { name: "C#", percentage: 64 },
      { name: "Go", percentage: 24 },
      { name: "YAML", percentage: 12 },
    ],
    framework: "ASP.NET Core 9",
    environment: "production",
    pipeline: {
      provider: "Azure Pipelines",
      status: "failing",
      lastRunAt: "2026-07-30T16:20:00Z",
      durationSeconds: 733,
    },
    tags: ["identity", "tier-0", "soc2"],
    members: [
      { id: "u6", name: "Marta Lindqvist", email: "marta@northwind.io", role: "owner" },
      { id: "u7", name: "Ibrahim Nasser", email: "ibrahim@northwind.io", role: "maintainer" },
    ],
    qualityScore: 79,
    securityScore: 66,
    coverage: 68.9,
    openVulnerabilities: { critical: 4, high: 12, medium: 24, low: 41 },
    lastScanAt: "2026-07-30T18:44:00Z",
    status: "active",
  },
  {
    id: "prj-orion-mobile",
    name: "Orion Mobile",
    key: "ORION",
    description: "Cross-platform mobile client for field operations teams.",
    provider: "bitbucket",
    repositoryUrl: "https://bitbucket.org/northwind/orion-mobile",
    defaultBranch: "develop",
    branches: ["develop", "main", "feat/offline-sync"],
    languages: [
      { name: "Kotlin", percentage: 46 },
      { name: "Swift", percentage: 42 },
      { name: "Dart", percentage: 12 },
    ],
    framework: "Native + KMP",
    environment: "staging",
    pipeline: {
      provider: "Bitbucket Pipelines",
      status: "passing",
      lastRunAt: "2026-07-29T22:11:00Z",
      durationSeconds: 908,
    },
    tags: ["mobile", "tier-2"],
    members: [{ id: "u8", name: "Sofia Reyes", email: "sofia@northwind.io", role: "owner" }],
    qualityScore: 83,
    securityScore: 91,
    coverage: 59.7,
    openVulnerabilities: { critical: 0, high: 1, medium: 8, low: 15 },
    lastScanAt: "2026-07-29T23:02:00Z",
    status: "active",
  },
  {
    id: "prj-helios-etl",
    name: "Helios Data Platform",
    key: "HELIOS",
    description: "Batch and streaming ETL pipelines feeding the analytics warehouse.",
    provider: "github",
    repositoryUrl: "https://github.com/northwind/helios-etl",
    defaultBranch: "main",
    branches: ["main", "feat/dbt-migration"],
    languages: [
      { name: "Python", percentage: 68 },
      { name: "SQL", percentage: 27 },
      { name: "Terraform", percentage: 5 },
    ],
    framework: "Airflow + dbt",
    environment: "production",
    pipeline: {
      provider: "GitHub Actions",
      status: "passing",
      lastRunAt: "2026-07-30T12:03:00Z",
      durationSeconds: 1290,
    },
    tags: ["data", "tier-1", "gdpr"],
    members: [
      { id: "u9", name: "Tobias Fenn", email: "tobias@northwind.io", role: "owner" },
      { id: "u10", name: "Lea Bouchard", email: "lea@northwind.io", role: "viewer" },
    ],
    qualityScore: 71,
    securityScore: 80,
    coverage: 52.3,
    openVulnerabilities: { critical: 1, high: 5, medium: 17, low: 28 },
    lastScanAt: "2026-07-30T13:30:00Z",
    status: "active",
  },
  {
    id: "prj-legacy-billing",
    name: "Legacy Billing Engine",
    key: "LEGACY",
    description: "Deprecated billing monolith kept for historical reconciliation.",
    provider: "gitlab",
    repositoryUrl: "https://gitlab.com/northwind/legacy-billing",
    defaultBranch: "master",
    branches: ["master"],
    languages: [
      { name: "Java", percentage: 88 },
      { name: "XML", percentage: 12 },
    ],
    framework: "Spring Boot 2",
    environment: "development",
    pipeline: {
      provider: "GitLab CI",
      status: "unknown",
      lastRunAt: "2026-06-11T09:00:00Z",
      durationSeconds: 0,
    },
    tags: ["deprecated"],
    members: [{ id: "u11", name: "Priya Raman", email: "priya@northwind.io", role: "maintainer" }],
    qualityScore: 48,
    securityScore: 51,
    coverage: 23.1,
    openVulnerabilities: { critical: 6, high: 21, medium: 44, low: 63 },
    lastScanAt: "2026-06-11T10:12:00Z",
    status: "archived",
  },
];

export const activities: ActivityItem[] = [
  {
    id: "a1",
    actor: "Omar Haddad",
    action: "started a security scan on",
    target: "Atlas Payments API",
    kind: "security",
    createdAt: "2026-07-30T19:52:00Z",
  },
  {
    id: "a2",
    actor: "Automation Runner",
    action: "completed regression suite for",
    target: "Nimbus Console",
    kind: "automation",
    createdAt: "2026-07-30T19:31:00Z",
  },
  {
    id: "a3",
    actor: "AI Analyst",
    action: "flagged a critical injection risk in",
    target: "Vault Identity Provider",
    kind: "security",
    createdAt: "2026-07-30T18:47:00Z",
  },
  {
    id: "a4",
    actor: "Rita Kovac",
    action: "approved an AI-generated patch on",
    target: "Atlas Payments API",
    kind: "fix",
    createdAt: "2026-07-30T18:04:00Z",
  },
  {
    id: "a5",
    actor: "Quality Engine",
    action: "reduced technical debt by 4.2h on",
    target: "Helios Data Platform",
    kind: "quality",
    createdAt: "2026-07-30T15:22:00Z",
  },
  {
    id: "a6",
    actor: "Marta Lindqvist",
    action: "invited a new maintainer to",
    target: "Vault Identity Provider",
    kind: "member",
    createdAt: "2026-07-30T13:10:00Z",
  },
  {
    id: "a7",
    actor: "Scheduler",
    action: "queued nightly SAST scan for",
    target: "Orion Mobile",
    kind: "scan",
    createdAt: "2026-07-30T11:58:00Z",
  },
];

export const health: SystemHealthComponent[] = [
  { id: "h1", name: "Scan Orchestrator", status: "operational", latencyMs: 128, uptime: 99.98 },
  { id: "h2", name: "Automation Grid", status: "degraded", latencyMs: 642, uptime: 99.21 },
  { id: "h3", name: "AI Analysis Engine", status: "operational", latencyMs: 311, uptime: 99.95 },
  { id: "h4", name: "Artifact Storage", status: "operational", latencyMs: 87, uptime: 99.99 },
  { id: "h5", name: "Webhook Ingress", status: "outage", latencyMs: 0, uptime: 97.4 },
];
