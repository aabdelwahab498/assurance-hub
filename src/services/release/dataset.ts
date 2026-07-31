/**
 * Deterministic Release Readiness reference dataset.
 *
 * Pure data generation — no business logic. Every record satisfies a contract
 * from `./types`, so swapping this module for API responses is a drop-in change.
 */
import type { RiskLevel, Severity } from "@/shared/enums";
import type {
  ApprovalRecord,
  ApplicationType,
  BlockingIssue,
  CheckCategory,
  CheckStatus,
  ComplianceFrameworkStatus,
  CriteriaCheck,
  DeploymentChecklistItem,
  DimensionScore,
  PipelineStage,
  QualityGate,
  ReleaseAssessment,
  ReleaseCertificate,
  ReleaseComment,
  ReleaseDimension,
  ReleaseEvidence,
  ReleaseHistoryEntry,
  ReleasePolicy,
  ReleaseReportDefinition,
  ReleaseStatus,
  RiskEntry,
  WebVital,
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

const rnd = mulberry(20260731);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hours = 0) =>
  new Date(NOW - daysAgo * 86400000 - hours * 3600000).toISOString();
const days = (n: number) =>
  Array.from({ length: n }, (_, i) => new Date(NOW - (n - 1 - i) * 86400000).toISOString().slice(0, 10));

const owners = [
  "A. Rahman",
  "L. Okafor",
  "M. Dvorak",
  "S. Iyer",
  "K. Lindqvist",
  "T. Moreau",
  "J. Alvarez",
];

/* ---------------------------------------------------------------- projects */

const projectSeeds: {
  id: string;
  name: string;
  type: ApplicationType;
  repo: string;
  url: string;
  target: string;
}[] = [
  { id: "prj-commerce", name: "Contoso Commerce", type: "website", repo: "contoso/commerce-web", url: "https://shop.contoso.com", target: "Azure App Service · West EU" },
  { id: "prj-ledger", name: "Ledger API Platform", type: "api", repo: "contoso/ledger-api", url: "https://api.contoso.com/ledger", target: "AKS · prod-eu-1" },
  { id: "prj-atlas", name: "Atlas SaaS Console", type: "saas", repo: "contoso/atlas-console", url: "https://atlas.contoso.com", target: "Cloudflare · global" },
  { id: "prj-field", name: "FieldOps Mobile", type: "mobile", repo: "contoso/fieldops-mobile", url: "https://apps.contoso.com/fieldops", target: "App Store + Play" },
  { id: "prj-vault", name: "Vault Desktop Suite", type: "desktop", repo: "contoso/vault-desktop", url: "https://downloads.contoso.com/vault", target: "MSIX + DMG channel" },
  { id: "prj-hrx", name: "HRX Internal Portal", type: "internal-system", repo: "contoso/hrx-portal", url: "https://hrx.internal.contoso.com", target: "On-prem · dc-fra" },
];

const statuses: ReleaseStatus[] = [
  "released",
  "awaiting-approval",
  "blocked",
  "in-progress",
  "approved",
  "draft",
  "rejected",
  "rolled-back",
];

export const assessments: ReleaseAssessment[] = Array.from({ length: 26 }, (_, i) => {
  const project = projectSeeds[i % projectSeeds.length];
  const status = i === 0 ? "awaiting-approval" : pick(statuses);
  const readiness = status === "released" || status === "approved" ? int(88, 98) : int(52, 92);
  return {
    id: `asm-${String(1204 - i).padStart(4, "0")}`,
    name: `${project.name} · Release Readiness ${i === 0 ? "R2026.07" : `R2026.${String(7 - (i % 7)).padStart(2, "0")}`}`,
    description: `Consolidated production readiness assessment covering automation, security, performance, accessibility, SEO, business validation and compliance for ${project.name}.`,
    projectId: project.id,
    projectName: project.name,
    version: `${2 + (i % 3)}.${(12 - i + 26) % 12}.${i % 5}`,
    environment: i % 4 === 0 ? "production" : i % 3 === 0 ? "staging" : "qa",
    applicationType: project.type,
    repository: project.repo,
    repositoryUrl: `https://github.com/${project.repo}`,
    branch: i === 0 ? "release/2026.07" : pick(["main", "release/2026.06", "hotfix/payments", "develop"]),
    productionUrl: project.url,
    deploymentTarget: project.target,
    status,
    readinessScore: readiness,
    aiConfidence: int(71, 96),
    blockingIssues: status === "blocked" ? int(2, 6) : int(0, 2),
    openFindings: int(4, 58),
    owner: pick(owners),
    createdAt: iso(30 + i, int(0, 20)),
    updatedAt: iso(i, int(0, 20)),
    targetDate: iso(-(i % 9) - 1),
  } satisfies ReleaseAssessment;
});

export const currentAssessment = assessments[0];

/* ------------------------------------------------------------- dimensions */

const dimensionMeta: { dimension: ReleaseDimension; label: string; weight: number; threshold: number }[] = [
  { dimension: "automation", label: "Automation", weight: 15, threshold: 85 },
  { dimension: "security", label: "Security", weight: 20, threshold: 90 },
  { dimension: "performance", label: "Performance", weight: 12, threshold: 80 },
  { dimension: "accessibility", label: "Accessibility", weight: 10, threshold: 85 },
  { dimension: "seo", label: "SEO", weight: 8, threshold: 75 },
  { dimension: "compliance", label: "Compliance", weight: 15, threshold: 90 },
  { dimension: "business-logic", label: "Business Logic", weight: 12, threshold: 90 },
  { dimension: "ai-review", label: "AI Review", weight: 5, threshold: 70 },
  { dimension: "developer-review", label: "Developer Review", weight: 3, threshold: 80 },
];

const dimensionScoreMap: Record<ReleaseDimension, number> = {
  automation: 91,
  security: 78,
  performance: 84,
  accessibility: 88,
  seo: 93,
  compliance: 86,
  "business-logic": 82,
  "ai-review": 89,
  "developer-review": 95,
};

export const dimensionScores: DimensionScore[] = dimensionMeta.map((meta) => {
  const score = dimensionScoreMap[meta.dimension];
  return {
    ...meta,
    score,
    delta: int(-6, 9),
    passing: score >= meta.threshold,
    contribution: Math.round((score * meta.weight) / 100),
  };
});

export const overallReadiness = Math.round(
  dimensionScores.reduce((sum, d) => sum + (d.score * d.weight) / 100, 0),
);

/* ----------------------------------------------------------- quality gates */

const gateSeeds: { name: string; dimension: ReleaseDimension; blocking: boolean; action: string; policy: string }[] = [
  { name: "Automated regression suite", dimension: "automation", blocking: true, action: "Fix 3 failing checkout regression cases in suite QA-114.", policy: "Tech Lead override, 1 approval" },
  { name: "Flaky test ratio", dimension: "automation", blocking: false, action: "Quarantine 4 flaky specs and re-run the nightly pipeline.", policy: "QA Lead override" },
  { name: "Critical vulnerabilities", dimension: "security", blocking: true, action: "Remediate CVE-2026-3311 in the payment gateway dependency.", policy: "No override permitted" },
  { name: "Secret exposure", dimension: "security", blocking: true, action: "Rotate the two detected staging tokens and purge git history.", policy: "Security Engineer override" },
  { name: "Core Web Vitals budget", dimension: "performance", blocking: false, action: "Reduce LCP on the category page below 2.5s.", policy: "Tech Lead override" },
  { name: "WCAG 2.2 AA conformance", dimension: "accessibility", blocking: true, action: "Resolve 6 contrast and 2 form-label violations.", policy: "Accessibility Lead override" },
  { name: "Indexability & metadata", dimension: "seo", blocking: false, action: "Add canonical tags to 4 paginated listing routes.", policy: "Auto-waived for internal systems" },
  { name: "GDPR data handling", dimension: "compliance", blocking: true, action: "Complete DPIA sign-off for the new analytics processor.", policy: "Compliance Officer override" },
  { name: "SOC 2 change management", dimension: "compliance", blocking: false, action: "Attach change ticket references to 3 merged PRs.", policy: "Compliance Officer override" },
  { name: "Critical business flows", dimension: "business-logic", blocking: true, action: "Validate refund and invoice generation flows end to end.", policy: "Product Owner override" },
  { name: "AI risk review", dimension: "ai-review", blocking: false, action: "Acknowledge 2 medium-confidence AI findings.", policy: "Auto-pass above 70 confidence" },
  { name: "Developer peer review", dimension: "developer-review", blocking: true, action: "Obtain second reviewer on 1 outstanding pull request.", policy: "No override permitted" },
];

export const qualityGates: QualityGate[] = gateSeeds.map((seed, i) => {
  const score = dimensionScoreMap[seed.dimension] + int(-8, 6);
  const meta = dimensionMeta.find((m) => m.dimension === seed.dimension)!;
  const status: QualityGate["status"] =
    i === 2 ? "failed" : i === 5 ? "failed" : score >= meta.threshold ? "passed" : score >= meta.threshold - 8 ? "warning" : "failed";
  return {
    id: `gate-${String(i + 1).padStart(2, "0")}`,
    assessmentId: currentAssessment.id,
    name: seed.name,
    dimension: seed.dimension,
    status: i === 8 ? "overridden" : status,
    weight: meta.weight,
    threshold: meta.threshold,
    score: Math.max(38, Math.min(100, score)),
    blocking: seed.blocking,
    recommendation:
      status === "passed"
        ? "Gate satisfied — no action required before deployment."
        : "Gate below threshold — remediate or request a documented override.",
    requiredAction: seed.action,
    overridePolicy: seed.policy,
    overriddenBy: i === 8 ? "M. Dvorak (Compliance Officer)" : undefined,
    updatedAt: iso(0, int(1, 30)),
  } satisfies QualityGate;
});

/* --------------------------------------------------------------- pipeline */

const stageSeeds: { label: string; description: string; owner: string }[] = [
  { label: "Project Registered", description: "Repository, environment and deployment target verified.", owner: "Platform" },
  { label: "Discovery", description: "Routes, endpoints, assets and dependency graph inventoried.", owner: "Platform" },
  { label: "Automation Tests", description: "Regression, smoke and E2E suites executed across browsers.", owner: "QA" },
  { label: "Security Analysis", description: "SAST, DAST, SCA, secrets and configuration scanning.", owner: "Security" },
  { label: "Performance", description: "Core Web Vitals, load profile and asset budget verification.", owner: "SRE" },
  { label: "Accessibility", description: "WCAG 2.2 AA automated and assisted conformance testing.", owner: "QA" },
  { label: "SEO", description: "Metadata, indexability, structured data and link integrity.", owner: "Growth" },
  { label: "Business Logic Validation", description: "Critical revenue and workflow scenarios verified.", owner: "Product" },
  { label: "Compliance", description: "OWASP, GDPR, ISO 27001, SOC 2 and PCI DSS control mapping.", owner: "Compliance" },
  { label: "AI Review", description: "AI correlation of findings, root causes and residual risk.", owner: "AI Engine" },
  { label: "Manual Review", description: "Human verification of blocking findings and overrides.", owner: "Tech Lead" },
  { label: "Final Approval", description: "Approval chain signatures collected and recorded.", owner: "Release Board" },
  { label: "Ready for Production", description: "Certificate issued and deployment window unlocked.", owner: "Release Board" },
];

export const pipelineStages: PipelineStage[] = stageSeeds.map((seed, i) => {
  const status: PipelineStage["status"] =
    i < 8 ? (i === 3 ? "warning" : "passed") : i === 8 ? "running" : i === 9 ? "pending" : "pending";
  const total = int(12, 240);
  return {
    id: `stage-${String(i + 1).padStart(2, "0")}`,
    assessmentId: currentAssessment.id,
    order: i + 1,
    label: seed.label,
    description: seed.description,
    status,
    checksTotal: total,
    checksPassed: status === "passed" ? total : status === "warning" ? total - int(2, 9) : status === "running" ? Math.floor(total * 0.4) : 0,
    durationMs: status === "pending" ? undefined : int(14, 900) * 1000,
    startedAt: status === "pending" ? undefined : iso(0, 12 - i),
    completedAt: status === "passed" || status === "warning" ? iso(0, 11 - i) : undefined,
    owner: seed.owner,
  } satisfies PipelineStage;
});

export const stageLogs: Record<string, string[]> = Object.fromEntries(
  pipelineStages.map((stage) => [
    stage.id,
    Array.from({ length: 14 }, (_, i) => {
      const level = i % 7 === 3 ? "WARN" : i % 11 === 5 ? "ERROR" : "INFO";
      return `${new Date(NOW - (14 - i) * 60000).toISOString()} [${level}] ${stage.label} · ${
        level === "ERROR"
          ? "check failed, see linked evidence"
          : level === "WARN"
            ? "threshold approaching, review recommended"
            : "check completed successfully"
      } (${i + 1}/14)`;
    }),
  ]),
);

/* -------------------------------------------------------------- approvals */

const approvalSeeds: { role: string; approver: string; required: boolean }[] = [
  { role: "Developer", approver: "J. Alvarez", required: true },
  { role: "QA Engineer", approver: "S. Iyer", required: true },
  { role: "Security Engineer", approver: "L. Okafor", required: true },
  { role: "Tech Lead", approver: "A. Rahman", required: true },
  { role: "Project Manager", approver: "T. Moreau", required: true },
  { role: "Client", approver: "K. Lindqvist (Contoso)", required: false },
];

export const approvals: ApprovalRecord[] = approvalSeeds.map((seed, i) => ({
  id: `apv-${String(i + 1).padStart(2, "0")}`,
  assessmentId: currentAssessment.id,
  role: seed.role,
  approver: seed.approver,
  status: i < 3 ? "approved" : i === 3 ? "pending" : "draft",
  order: i + 1,
  required: seed.required,
  comment:
    i < 3
      ? "Reviewed the consolidated evidence set and the outstanding gate overrides. No objections."
      : undefined,
  decidedAt: i < 3 ? iso(0, 20 - i * 4) : undefined,
  signature: i < 3 ? `sig:${seed.approver.replace(/\W/g, "").toLowerCase()}:${1000 + i}` : undefined,
}));

export const releaseComments: ReleaseComment[] = [
  {
    id: "cmt-01",
    assessmentId: currentAssessment.id,
    author: "L. Okafor",
    role: "Security Engineer",
    body: "CVE-2026-3311 must be patched before I can sign. The compensating WAF rule is not sufficient for a payment path.",
    createdAt: iso(0, 22),
  },
  {
    id: "cmt-02",
    assessmentId: currentAssessment.id,
    author: "S. Iyer",
    role: "QA Engineer",
    body: "Regression suite is green apart from three checkout cases tied to the same dependency. Re-run scheduled after the patch.",
    createdAt: iso(0, 18),
  },
  {
    id: "cmt-03",
    assessmentId: currentAssessment.id,
    author: "A. Rahman",
    role: "Tech Lead",
    body: "Holding final approval until the security gate clears. Accessibility fixes are already merged to release/2026.07.",
    createdAt: iso(0, 6),
  },
];

/* ----------------------------------------------------------------- checks */

const checkStatuses: CheckStatus[] = ["pass", "pass", "pass", "warn", "fail", "pending"];
const severities: Severity[] = ["critical", "high", "medium", "low", "info"];

function makeChecks(
  category: CheckCategory,
  groups: Record<string, string[]>,
  prefix: string,
  standard?: (group: string) => string,
): CriteriaCheck[] {
  const out: CriteriaCheck[] = [];
  let n = 0;
  for (const [group, labels] of Object.entries(groups)) {
    for (const label of labels) {
      n += 1;
      const status = pick(checkStatuses);
      out.push({
        id: `${prefix}-${String(n).padStart(3, "0")}`,
        assessmentId: currentAssessment.id,
        category,
        group,
        label,
        description: `Verifies "${label}" against the release policy defined for ${group.toLowerCase()}.`,
        status,
        severity: status === "fail" ? pick(["critical", "high"]) : status === "warn" ? "medium" : pick(severities),
        score: status === "pass" ? int(92, 100) : status === "warn" ? int(64, 88) : status === "fail" ? int(18, 58) : 0,
        standard: standard?.(group),
        recommendation:
          status === "pass"
            ? "No action required."
            : status === "fail"
              ? "Blocking — remediate before requesting final approval."
              : "Review and confirm the residual risk is acceptable for this release.",
        owner: pick(owners),
        evidenceId: `evd-${String((n % 18) + 1).padStart(3, "0")}`,
        updatedAt: iso(int(0, 6), int(0, 20)),
      });
    }
  }
  return out;
}

export const businessChecks = makeChecks(
  "business-validation",
  {
    "Identity & Access": ["Authentication", "Authorization", "Registration", "Role Permissions"],
    Commerce: ["Payments", "Shopping Cart", "Checkout", "Invoices"],
    Communication: ["Emails", "Notifications"],
    "Data & Content": ["Reports", "Search", "Filtering", "File Upload", "Downloads"],
    Ecosystem: ["Integrations", "Custom Business Rules"],
  },
  "bvc",
);

export const accessibilityChecks = makeChecks(
  "accessibility",
  {
    "WCAG Conformance": ["WCAG 2.2 Level A", "WCAG 2.2 Level AA", "ARIA landmark usage"],
    Interaction: ["Keyboard Navigation", "Focus visibility", "Screen Reader announcements"],
    Presentation: ["Contrast ratios", "Text resizing", "Motion preferences"],
    Structure: ["Forms", "Labels", "Images alt text", "Headings hierarchy", "Tables semantics"],
  },
  "a11y",
  (group) => (group === "WCAG Conformance" ? "WCAG 2.2 AA" : "EN 301 549"),
);

export const performanceChecks = makeChecks(
  "performance",
  {
    "Core Web Vitals": ["LCP under budget", "CLS under budget", "INP under budget", "TTFB under budget"],
    Delivery: ["Asset Size", "Caching policy", "Compression", "Lazy Loading"],
    Runtime: ["Page Load under 3s", "Main-thread blocking time", "Third-party script budget"],
  },
  "perf",
);

export const seoChecks = makeChecks(
  "seo",
  {
    Metadata: ["Meta Tags", "Canonical", "Open Graph", "Twitter Cards"],
    Crawlability: ["Robots", "Sitemap", "Redirects", "Broken Links"],
    Enrichment: ["Structured Data", "Hreflang coverage"],
  },
  "seo",
);

export const complianceChecks = makeChecks(
  "compliance",
  {
    "Application Security": ["OWASP Top 10 coverage", "CWE mapping completeness", "CVSS scoring accuracy"],
    "Data Protection": ["GDPR lawful basis", "GDPR data subject rights", "Data retention policy"],
    Certification: ["ISO 27001 controls", "SOC 2 Type II evidence", "PCI DSS SAQ scope"],
    Internal: ["Internal Policies", "Change management records"],
  },
  "cmp",
  (group) => (group === "Certification" ? "ISO 27001 / SOC 2" : group === "Data Protection" ? "GDPR" : "OWASP / CWE"),
);

export const allChecks: Record<CheckCategory, CriteriaCheck[]> = {
  "business-validation": businessChecks,
  accessibility: accessibilityChecks,
  performance: performanceChecks,
  seo: seoChecks,
  compliance: complianceChecks,
};

export const webVitals: WebVital[] = [
  { id: "wv-lcp", label: "Largest Contentful Paint", metric: "LCP", value: 2310, unit: "ms", budget: 2500, status: "pass", page: "/" },
  { id: "wv-cls", label: "Cumulative Layout Shift", metric: "CLS", value: 0.14, unit: "score", budget: 0.1, status: "fail", page: "/category" },
  { id: "wv-inp", label: "Interaction to Next Paint", metric: "INP", value: 186, unit: "ms", budget: 200, status: "pass", page: "/checkout" },
  { id: "wv-ttfb", label: "Time to First Byte", metric: "TTFB", value: 620, unit: "ms", budget: 800, status: "pass", page: "/" },
  { id: "wv-fcp", label: "First Contentful Paint", metric: "FCP", value: 1490, unit: "ms", budget: 1800, status: "pass", page: "/" },
  { id: "wv-tbt", label: "Total Blocking Time", metric: "TBT", value: 340, unit: "ms", budget: 300, status: "warn", page: "/product" },
];

export const performanceBudgets = [
  { id: "bdg-js", label: "JavaScript bundle", value: 412, budget: 350, unit: "KB" },
  { id: "bdg-css", label: "CSS bundle", value: 84, budget: 100, unit: "KB" },
  { id: "bdg-img", label: "Images per page", value: 1180, budget: 1500, unit: "KB" },
  { id: "bdg-req", label: "Requests per page", value: 64, budget: 80, unit: "req" },
  { id: "bdg-font", label: "Web fonts", value: 132, budget: 150, unit: "KB" },
];

export const complianceFrameworks: ComplianceFrameworkStatus[] = [
  { id: "fw-owasp", name: "OWASP ASVS", version: "4.0.3", controlsTotal: 128, controlsPassed: 116, controlsFailed: 12, score: 91, status: "warn", lastAssessedAt: iso(1) },
  { id: "fw-gdpr", name: "GDPR", version: "2016/679", controlsTotal: 42, controlsPassed: 38, controlsFailed: 4, score: 90, status: "warn", lastAssessedAt: iso(2) },
  { id: "fw-iso", name: "ISO 27001", version: "2022", controlsTotal: 93, controlsPassed: 88, controlsFailed: 5, score: 95, status: "pass", lastAssessedAt: iso(4) },
  { id: "fw-soc2", name: "SOC 2", version: "Type II", controlsTotal: 64, controlsPassed: 57, controlsFailed: 7, score: 89, status: "warn", lastAssessedAt: iso(3) },
  { id: "fw-pci", name: "PCI DSS", version: "4.0", controlsTotal: 78, controlsPassed: 70, controlsFailed: 8, score: 90, status: "warn", lastAssessedAt: iso(5) },
  { id: "fw-internal", name: "Internal Policies", version: "2026.1", controlsTotal: 36, controlsPassed: 36, controlsFailed: 0, score: 100, status: "pass", lastAssessedAt: iso(1) },
];

/* ------------------------------------------------------------------ risks */

const riskTitles = [
  "Unpatched payment dependency in production path",
  "Checkout regression coverage below policy",
  "Category page layout shift above budget",
  "Contrast failures on primary CTA",
  "Missing canonical tags on paginated routes",
  "DPIA outstanding for analytics processor",
  "Refund workflow lacks negative-path coverage",
  "Secrets present in build logs",
  "No documented rollback for schema change",
  "Third-party script blocking main thread",
  "Incomplete SOC 2 change records",
  "Rate limiting absent on public API",
  "Backup restore untested this quarter",
  "Session fixation risk in SSO handoff",
];

const levels: RiskLevel[] = ["critical", "high", "moderate", "low", "negligible"];

export const risks: RiskEntry[] = riskTitles.map((title, i) => {
  const likelihood = (int(1, 5) as RiskEntry["likelihood"]);
  const businessImpact = (int(1, 5) as RiskEntry["businessImpact"]);
  const composite = Math.round((likelihood + businessImpact) / 2);
  return {
    id: `risk-${String(i + 1).padStart(2, "0")}`,
    assessmentId: currentAssessment.id,
    title,
    dimension: dimensionMeta[i % dimensionMeta.length].dimension,
    likelihood,
    businessImpact,
    technicalImpact: int(1, 5) as RiskEntry["technicalImpact"],
    operationalImpact: int(1, 5) as RiskEntry["operationalImpact"],
    complianceImpact: int(1, 5) as RiskEntry["complianceImpact"],
    overall: levels[Math.max(0, 5 - composite)] ?? "moderate",
    mitigation: "Assign an owner, remediate before the deployment window, or record a formal risk acceptance.",
    owner: pick(owners),
  } satisfies RiskEntry;
});

/* --------------------------------------------------- deployment checklist */

const checklistSeeds: Record<string, string[]> = {
  Data: ["Database Migration", "Backups verified", "Data seeding validated"],
  Configuration: ["Environment Variables", "Secrets rotated", "Feature flags reviewed"],
  Platform: ["SSL certificates valid", "CDN cache purge plan", "Health Checks configured"],
  Observability: ["Monitoring dashboards", "Logging pipeline", "Alert routing"],
  Continuity: ["Rollback Plan", "Disaster Recovery drill", "On-call roster confirmed"],
};

export const checklistItems: DeploymentChecklistItem[] = Object.entries(checklistSeeds).flatMap(
  ([category, labels], gi) =>
    labels.map((label, li) => {
      const status = pick(["pass", "pass", "pass", "pending", "fail"] as CheckStatus[]);
      return {
        id: `dcl-${gi}${li}`,
        assessmentId: currentAssessment.id,
        category,
        label,
        description: `${label} verified and signed off by the ${category.toLowerCase()} owner prior to the deployment window.`,
        status,
        required: li < 2,
        owner: pick(owners),
        updatedAt: iso(int(0, 5), int(0, 20)),
      } satisfies DeploymentChecklistItem;
    }),
);

/* --------------------------------------------------------------- evidence */

export const evidence: ReleaseEvidence[] = Array.from({ length: 24 }, (_, i) => ({
  id: `evd-${String(i + 1).padStart(3, "0")}`,
  assessmentId: currentAssessment.id,
  title: pick([
    "Checkout regression run",
    "DAST scan report",
    "Axe accessibility audit",
    "Lighthouse performance trace",
    "SEO crawl export",
    "GDPR DPIA attestation",
    "Dependency SBOM",
    "Manual review notes",
  ]) + ` — ${i + 1}`,
  kind: pick(["screenshot", "log", "report", "trace", "scan", "video", "attestation"] as ReleaseEvidence["kind"][]),
  dimension: dimensionMeta[i % dimensionMeta.length].dimension,
  sizeBytes: int(24, 9800) * 1024,
  hash: `sha256:${(rnd().toString(16) + rnd().toString(16)).replace(/0\./g, "").slice(0, 40)}`,
  capturedAt: iso(int(0, 12), int(0, 23)),
  capturedBy: pick(owners),
  reference: `artifacts/release/${currentAssessment.id}/evidence-${i + 1}`,
}));

/* --------------------------------------------------------- blocking issues */

export const blockingIssues: BlockingIssue[] = [
  { id: "blk-01", assessmentId: currentAssessment.id, title: "CVE-2026-3311 — critical RCE in payment SDK", dimension: "security", severity: "critical", gateId: "gate-03", owner: "L. Okafor", detectedAt: iso(1, 4) },
  { id: "blk-02", assessmentId: currentAssessment.id, title: "Two staging tokens exposed in build logs", dimension: "security", severity: "high", gateId: "gate-04", owner: "L. Okafor", detectedAt: iso(1, 9) },
  { id: "blk-03", assessmentId: currentAssessment.id, title: "6 WCAG contrast violations on primary CTA", dimension: "accessibility", severity: "high", gateId: "gate-06", owner: "S. Iyer", detectedAt: iso(2, 2) },
  { id: "blk-04", assessmentId: currentAssessment.id, title: "Refund flow missing negative-path validation", dimension: "business-logic", severity: "high", gateId: "gate-10", owner: "T. Moreau", detectedAt: iso(2, 11) },
  { id: "blk-05", assessmentId: currentAssessment.id, title: "DPIA sign-off outstanding for analytics processor", dimension: "compliance", severity: "medium", gateId: "gate-08", owner: "M. Dvorak", detectedAt: iso(3, 6) },
];

/* ---------------------------------------------------------------- history */

const kinds = ["major", "minor", "patch", "hotfix", "rollback"] as const;

export const history: ReleaseHistoryEntry[] = Array.from({ length: 22 }, (_, i) => {
  const project = projectSeeds[i % projectSeeds.length];
  const kind = i === 0 ? "minor" : pick(kinds);
  return {
    id: `rel-${String(880 - i).padStart(4, "0")}`,
    projectName: project.name,
    version: `${3 - Math.floor(i / 9)}.${(20 - i + 12) % 12}.${i % 6}`,
    kind,
    status: kind === "rollback" ? "rolled-back" : "released",
    releasedAt: iso(i * 9 + 2, int(0, 20)),
    readinessScore: int(74, 99),
    incidents: kind === "rollback" ? int(1, 3) : int(0, 1),
    changes: int(12, 190),
    certificateId: `cert-${String(880 - i).padStart(4, "0")}`,
    notes:
      kind === "rollback"
        ? "Rolled back after elevated 5xx rate on the checkout service."
        : "Released within the approved window with all blocking gates satisfied.",
  } satisfies ReleaseHistoryEntry;
});

/* ----------------------------------------------------------- certificates */

export const certificates: ReleaseCertificate[] = history.slice(0, 12).map((entry, i) => ({
  id: `cert-${String(880 - i).padStart(4, "0")}`,
  assessmentId: assessments[(i + 1) % assessments.length].id,
  certificateNumber: `RRC-2026-${String(4120 - i)}`,
  projectName: entry.projectName,
  version: entry.version,
  environment: "production",
  releaseDate: entry.releasedAt,
  issuedBy: "Contoso Release Board",
  overallScore: entry.readinessScore,
  scores: dimensionScores,
  complianceStatus: complianceFrameworks,
  approvals,
  signaturePlaceholder: `PENDING-DIGITAL-SIGNATURE::RRC-2026-${String(4120 - i)}`,
  qrPayload: `https://assurance.contoso.com/verify/RRC-2026-${String(4120 - i)}`,
  validUntil: iso(-180),
}));

/* --------------------------------------------------------------- reports */

export const reportDefinitions: ReleaseReportDefinition[] = [
  { id: "rep-exec", name: "Executive Release Report", audience: "executive", description: "One-page readiness verdict, scores, risk posture and approval chain.", sections: ["Verdict", "Readiness score", "Risk distribution", "Approvals"], formats: ["pdf", "xlsx"], lastGeneratedAt: iso(1) },
  { id: "rep-dev", name: "Developer Report", audience: "developer", description: "Failing gates, blocking findings and required code-level actions.", sections: ["Blocking issues", "Failing checks", "Remediation actions"], formats: ["pdf", "csv", "json"], lastGeneratedAt: iso(0, 6) },
  { id: "rep-qa", name: "QA Report", audience: "qa", description: "Automation coverage, regression results and verification evidence.", sections: ["Suite results", "Coverage", "Evidence index"], formats: ["pdf", "xlsx", "csv"], lastGeneratedAt: iso(2) },
  { id: "rep-sec", name: "Security Report", audience: "security", description: "Vulnerabilities, secrets, dependencies and residual security risk.", sections: ["Findings", "CVSS distribution", "Exceptions"], formats: ["pdf", "sarif", "json"], lastGeneratedAt: iso(1, 8) },
  { id: "rep-comp", name: "Compliance Report", audience: "compliance", description: "Control mapping across OWASP, GDPR, ISO 27001, SOC 2 and PCI DSS.", sections: ["Framework status", "Control evidence", "Gaps"], formats: ["pdf", "xlsx"], lastGeneratedAt: iso(3) },
  { id: "rep-client", name: "Client Report", audience: "client", description: "Client-facing readiness summary and release certificate package.", sections: ["Summary", "Scores", "Certificate"], formats: ["pdf"], lastGeneratedAt: iso(5) },
];

/* -------------------------------------------------------------- policies */

export const policies: ReleasePolicy[] = [
  { id: "pol-01", name: "Minimum readiness score", category: "release", description: "Overall readiness required before a release may be approved.", value: "85", enabled: true, updatedAt: iso(12) },
  { id: "pol-02", name: "Block on critical findings", category: "release", description: "Any open critical security finding blocks the release.", value: "enabled", enabled: true, updatedAt: iso(12) },
  { id: "pol-03", name: "Required approvers", category: "approval", description: "Roles that must sign before production deployment.", value: "Developer, QA, Security, Tech Lead, PM", enabled: true, updatedAt: iso(9) },
  { id: "pol-04", name: "Client approval", category: "approval", description: "Client counter-signature required for external products.", value: "optional", enabled: false, updatedAt: iso(9) },
  { id: "pol-05", name: "Gate override quorum", category: "gate", description: "Number of approvals needed to override a non-blocking gate.", value: "2", enabled: true, updatedAt: iso(7) },
  { id: "pol-06", name: "Security gate threshold", category: "threshold", description: "Minimum security dimension score.", value: "90", enabled: true, updatedAt: iso(7) },
  { id: "pol-07", name: "Accessibility threshold", category: "threshold", description: "Minimum WCAG conformance score.", value: "85", enabled: true, updatedAt: iso(7) },
  { id: "pol-08", name: "Approval reminders", category: "notification", description: "Reminder cadence for pending approvers.", value: "every 12h", enabled: true, updatedAt: iso(4) },
  { id: "pol-09", name: "Certificate template", category: "certificate", description: "Template used when issuing release certificates.", value: "Contoso Enterprise 2026", enabled: true, updatedAt: iso(4) },
];

/* -------------------------------------------------------------- analytics */

export const readinessTrend = days(30).map((date, i) => ({
  date,
  readiness: Math.min(99, 62 + i + int(-4, 4)),
  risk: Math.max(6, 44 - i + int(-4, 4)),
}));

export const historicalReleases = days(12).map((date) => ({
  date,
  released: int(1, 6),
  blocked: int(0, 3),
  rolledBack: int(0, 1),
}));

export const gateTrend = days(14).map((date) => ({
  date,
  passed: int(7, 12),
  failed: int(0, 4),
  overridden: int(0, 2),
}));

export const riskDistribution: { level: RiskLevel; count: number }[] = levels.map((level) => ({
  level,
  count: risks.filter((r) => r.overall === level).length,
}));
