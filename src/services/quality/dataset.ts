/**
 * Deterministic Code Quality reference dataset.
 */
import type { Severity } from "@/shared/enums";
import type {
  QualityGateRule,
  QualityHotspot,
  QualityIssue,
  QualityIssueStatus,
  QualityRuleType,
  QualityRuleset,
  QualityTrendPoint,
} from "./types";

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

const rnd = mulberry(20260401);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hours = 0) => new Date(NOW - daysAgo * 86400000 - hours * 3600000).toISOString();
const days = (n: number) =>
  Array.from({ length: n }, (_, i) => new Date(NOW - (n - 1 - i) * 86400000).toISOString().slice(0, 10));

const projects = ["Contoso Commerce", "Ledger API Platform", "Atlas SaaS Console", "FieldOps Mobile", "Vault Desktop Suite", "HRX Internal Portal"];
const owners = ["A. Rahman", "L. Okafor", "M. Dvorak", "S. Iyer", "K. Lindqvist", "T. Moreau", "J. Alvarez"];
const severities: Severity[] = ["critical", "high", "medium", "low", "info"];
const ruleTypes: QualityRuleType[] = ["code-smell", "bug", "vulnerability", "duplication", "complexity", "dead-code"];
const statuses: QualityIssueStatus[] = ["open", "confirmed", "in-progress", "resolved", "wont-fix", "false-positive"];

const files = [
  "src/checkout/payment-gateway.ts",
  "src/checkout/cart-service.ts",
  "src/auth/session-manager.ts",
  "src/auth/token-validator.ts",
  "src/catalog/search-index.ts",
  "src/catalog/product-repository.ts",
  "src/notifications/email-dispatcher.ts",
  "src/reports/export-worker.ts",
  "src/shared/http-client.ts",
  "src/shared/date-utils.ts",
  "src/admin/user-controller.ts",
  "src/admin/role-service.ts",
  "src/mobile/sync-engine.ts",
  "src/desktop/updater.ts",
  "src/api/webhook-handler.ts",
  "src/api/rate-limiter.ts",
  "src/billing/invoice-generator.ts",
  "src/billing/subscription-service.ts",
];

const ruleCatalog: { rule: string; type: QualityRuleType; message: string }[] = [
  { rule: "S3776", type: "complexity", message: "Cognitive complexity of function exceeds the 15 threshold." },
  { rule: "S1192", type: "duplication", message: "Duplicated string literal should be extracted to a constant." },
  { rule: "S107", type: "code-smell", message: "Function has too many parameters." },
  { rule: "S1128", type: "dead-code", message: "Unused import should be removed." },
  { rule: "S5443", type: "vulnerability", message: "Sensitive data should not be logged in plaintext." },
  { rule: "S2589", type: "bug", message: "Boolean expression should not be gratuitous." },
  { rule: "S1854", type: "dead-code", message: "Dead store to local variable." },
  { rule: "S125", type: "code-smell", message: "Commented-out code should be removed." },
  { rule: "S3358", type: "complexity", message: "Ternary operators should not be nested." },
  { rule: "S4144", type: "duplication", message: "Function has identical implementation to another function." },
  { rule: "S2245", type: "vulnerability", message: "Insecure random number generator used for security-sensitive value." },
  { rule: "S1481", type: "code-smell", message: "Unused local variable should be removed." },
];

export const issues: QualityIssue[] = Array.from({ length: 164 }, (_, i) => {
  const catalog = ruleCatalog[i % ruleCatalog.length];
  const severity: Severity =
    catalog.type === "vulnerability"
      ? pick<Severity>(["critical", "high"])
      : catalog.type === "bug"
        ? pick<Severity>(["high", "medium"])
        : pick(severities);
  return {
    id: `qi-${String(i + 1).padStart(4, "0")}`,
    rule: catalog.rule,
    ruleType: catalog.type,
    message: catalog.message,
    severity,
    status: i < 6 ? "open" : pick(statuses),
    file: pick(files),
    line: int(8, 640),
    project: pick(projects),
    effortMinutes: int(5, 240),
    tags: [catalog.type, pick(["backend", "frontend", "shared", "infra"])],
    detectedAt: iso(int(2, 120)),
    updatedAt: iso(int(0, 20), int(0, 20)),
    assignee: rnd() > 0.35 ? pick(owners) : undefined,
  } satisfies QualityIssue;
});

export const hotspots: QualityHotspot[] = files.map((file, i) => {
  const fileIssues = issues.filter((x) => x.file === file).length;
  const complexity = int(8, 96);
  return {
    id: `hs-${String(i + 1).padStart(3, "0")}`,
    file,
    project: pick(projects),
    issues: fileIssues,
    complexity,
    duplicationPercent: int(0, 38),
    churn: int(2, 64),
    coverage: int(22, 98),
    maintainabilityRating: complexity > 75 ? "E" : complexity > 55 ? "D" : complexity > 35 ? "C" : complexity > 18 ? "B" : "A",
    lastModifiedAt: iso(int(0, 30)),
  } satisfies QualityHotspot;
}).sort((a, b) => b.issues - a.issues || b.complexity - a.complexity);

export const gateRules: QualityGateRule[] = [
  { id: "qgr-01", metric: "maintainability", label: "Maintainability rating", operator: "gte", threshold: 80, unit: "score", enabled: true, blocking: true },
  { id: "qgr-02", metric: "coverage", label: "New code coverage", operator: "gte", threshold: 75, unit: "percent", enabled: true, blocking: true },
  { id: "qgr-03", metric: "duplication", label: "Duplicated lines", operator: "lte", threshold: 5, unit: "percent", enabled: true, blocking: false },
  { id: "qgr-04", metric: "complexity", label: "Cognitive complexity per function", operator: "lte", threshold: 15, unit: "count", enabled: true, blocking: false },
  { id: "qgr-05", metric: "critical-issues", label: "Critical / blocker issues", operator: "eq", threshold: 0, unit: "count", enabled: true, blocking: true },
  { id: "qgr-06", metric: "security-hotspots", label: "Unreviewed security hotspots", operator: "eq", threshold: 0, unit: "count", enabled: false, blocking: false },
  { id: "qgr-07", metric: "tech-debt-ratio", label: "Technical debt ratio", operator: "lte", threshold: 5, unit: "percent", enabled: true, blocking: false },
];

export const rulesets: QualityRuleset[] = [
  { id: "rs-01", name: "TypeScript — Recommended", description: "Baseline static analysis rules for TypeScript services and SPA code.", language: "TypeScript", rulesEnabled: 214, rulesTotal: 260, active: true, updatedAt: iso(4) },
  { id: "rs-02", name: "TypeScript — Security Extended", description: "OWASP-aligned rules covering injection, secrets and unsafe deserialization.", language: "TypeScript", rulesEnabled: 58, rulesTotal: 72, active: true, updatedAt: iso(9) },
  { id: "rs-03", name: "C# — Enterprise", description: "Naming, complexity and reliability rules for .NET services.", language: "C#", rulesEnabled: 189, rulesTotal: 240, active: true, updatedAt: iso(15) },
  { id: "rs-04", name: "SQL — Data Access", description: "Query complexity, injection and index-usage checks.", language: "SQL", rulesEnabled: 41, rulesTotal: 50, active: false, updatedAt: iso(28) },
];

export const trend: QualityTrendPoint[] = days(90).map((date, i) => ({
  date,
  maintainability: Math.round(74 + Math.sin(i / 9) * 6 + int(-2, 2)),
  coverage: Math.round(68 + i * 0.12 + int(-2, 2)),
  duplication: Math.round(9 - i * 0.03 + int(-1, 1) * 1),
  complexity: Math.round(22 + Math.cos(i / 14) * 4 + int(-1, 1)),
  techDebtHours: Math.round(420 - i * 1.6 + int(-8, 8)),
}));

export const issuesBySeverity = severities.map((severity) => ({
  severity,
  count: issues.filter((i) => i.severity === severity).length,
}));

export const issuesByType = ruleTypes.map((type) => ({
  type,
  count: issues.filter((i) => i.ruleType === type).length,
}));
