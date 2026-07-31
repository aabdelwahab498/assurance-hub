/**
 * AI Remediation Center — deterministic in-memory dataset.
 *
 * Every record is derived from a seeded PRNG so the UI is stable across
 * reloads. When the ASP.NET Core API lands this file is deleted and only
 * `index.ts` (the adapters) changes.
 */
import type {
  AiExplanation,
  DiffLine,
  ExplanationAudience,
  FixDiff,
  FixOption,
  FixProposal,
  ImpactAnalysis,
  LearningEntry,
  PatchBundle,
  RegressionAnalysis,
  RelatedFindings,
  RemediationFinding,
  RemediationHistoryEntry,
  RemediationReport,
  RemediationSettings,
  RiskAnalysis,
  RoadmapPhase,
  RootCauseAnalysis,
  RootCauseNode,
  SourceFile,
  SourceNode,
  VerificationRun,
} from "./types";
import { AnalyzerId, SourceModule } from "./types";
import type { IssueStatus, Priority, RiskLevel, Severity } from "@/shared/enums";

/* ----------------------------------------------------------------- random */

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const pick = <T,>(rng: () => number, list: readonly T[]) => list[Math.floor(rng() * list.length)];
const int = (rng: () => number, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

const DAY = 86_400_000;
const BASE = Date.UTC(2026, 6, 31, 9, 0, 0);
const iso = (daysAgo: number, hours = 0) => new Date(BASE - daysAgo * DAY - hours * 3_600_000).toISOString();

/* --------------------------------------------------------------- catalogs */

const modules = Object.values(SourceModule);
const analyzers = Object.values(AnalyzerId);
const severities: Severity[] = ["critical", "high", "medium", "low", "info"];
const priorities: Priority[] = ["critical", "high", "medium", "low"];
const statuses: IssueStatus[] = ["open", "triaged", "in-progress", "resolved", "reopened", "ignored"];
const projects = ["Atlas Commerce", "Helios Portal", "Nimbus API", "Orion Mobile", "Vertex Admin"];
const owners = ["Lina Haddad", "Marcus Reed", "Sofia Rossi", "Daniel Okafor", "Yuki Tanaka", "Unassigned"];
const branches = ["main", "develop", "release/2026.7"];

const categoriesByModule: Record<string, string[]> = {
  automation: ["Flaky Test", "Broken Selector", "Assertion Failure", "Test Data"],
  security: ["Injection", "Broken Auth", "Sensitive Data", "Vulnerable Dependency", "Secret Exposure"],
  seo: ["Metadata", "Indexability", "Structured Data", "Internal Linking"],
  performance: ["Bundle Size", "Slow Query", "Render Blocking", "Memory Leak"],
  accessibility: ["Contrast", "ARIA", "Keyboard Trap", "Alt Text"],
  business: ["Validation Rule", "Pricing Logic", "Workflow Gap"],
  "code-quality": ["Duplication", "Complexity", "Dead Code", "Type Safety"],
  "ai-security": ["Prompt Injection", "Model Abuse", "Data Leakage"],
  "backend-analysis": ["N+1 Query", "Transaction Scope", "Unsafe Deserialization"],
};

const titlesByCategory: Record<string, string> = {
  "Flaky Test": "Checkout regression test fails intermittently on retry",
  "Broken Selector": "Locator no longer matches the redesigned pricing table",
  "Assertion Failure": "Order total assertion drifts by rounding remainder",
  "Test Data": "Seeded fixture user lacks the entitlement under test",
  Injection: "Unparameterised SQL built from request query string",
  "Broken Auth": "Session token accepted after logout revocation",
  "Sensitive Data": "PII written to structured application logs",
  "Vulnerable Dependency": "Transitive package ships a known RCE advisory",
  "Secret Exposure": "Service credential committed inside a config default",
  Metadata: "Duplicate meta description across paginated listings",
  Indexability: "Canonical tag points at a redirected URL",
  "Structured Data": "Product schema missing required offer fields",
  "Internal Linking": "Orphaned category page has no inbound links",
  "Bundle Size": "Chart library imported eagerly into the shell bundle",
  "Slow Query": "Unindexed lookup drives 1.8s p95 on the orders list",
  "Render Blocking": "Synchronous font import blocks first contentful paint",
  "Memory Leak": "Event subscription never detaches on unmount",
  Contrast: "Muted body text fails WCAG AA contrast on cards",
  ARIA: "Interactive row lacks an accessible name",
  "Keyboard Trap": "Modal dialog traps focus without an escape path",
  "Alt Text": "Decorative hero image exposes a filename as alt text",
  "Validation Rule": "Discount stacking bypasses the maximum threshold",
  "Pricing Logic": "Tax applied before promotional discount",
  "Workflow Gap": "Refund flow skips the approval checkpoint",
  Duplication: "Identical formatting helper duplicated across modules",
  Complexity: "Cyclomatic complexity of 34 in the pricing resolver",
  "Dead Code": "Unreachable branch left after the feature flag removal",
  "Type Safety": "Implicit any leaks through the API response mapper",
  "Prompt Injection": "User content concatenated directly into the system prompt",
  "Model Abuse": "No rate limiting on the completion endpoint",
  "Data Leakage": "Model context includes unredacted customer records",
  "N+1 Query": "Order lines loaded per row inside the projection loop",
  "Transaction Scope": "Write spans two transactions without compensation",
  "Unsafe Deserialization": "Binary formatter used on untrusted payload",
};

const files = [
  "src/features/checkout/pricing-resolver.ts",
  "src/features/orders/order-table.tsx",
  "src/api/controllers/PaymentsController.cs",
  "src/components/layout/app-shell.tsx",
  "src/services/catalog/query.ts",
  "src/routes/products/$slug.tsx",
  "src/lib/http-client.ts",
  "src/features/auth/session-store.ts",
];

/* --------------------------------------------------------------- findings */

export const findings: RemediationFinding[] = Array.from({ length: 96 }, (_, i) => {
  const rng = mulberry(1_337 + i * 97);
  const sourceModule = modules[i % modules.length];
  const category = pick(rng, categoriesByModule[sourceModule]);
  const severity = pick(rng, severities);
  const detected = int(rng, 0, 90);
  const key = `REM-${(1000 + i).toString()}`;
  return {
    id: `finding-${i + 1}`,
    key,
    title: titlesByCategory[category] ?? `${category} issue detected by static analysis`,
    description: `${category} detected by the ${sourceModule} analyzer. The pattern was observed ${int(
      rng,
      1,
      14,
    )} times across the last scan window and is reproducible in the ${pick(rng, [
      "staging",
      "qa",
      "production",
    ])} environment.`,
    category,
    sourceModule,
    analyzer: pick(rng, analyzers),
    severity,
    priority: pick(rng, priorities),
    confidence: int(rng, 58, 99),
    project: pick(rng, projects),
    module: pick(rng, ["Checkout", "Catalog", "Identity", "Payments", "Reporting", "Shell"]),
    file: pick(rng, files),
    line: int(rng, 12, 480),
    status: pick(rng, statuses),
    owner: pick(rng, owners),
    tags: [category.toLowerCase().replace(/\s+/g, "-"), sourceModule, severity],
    detectedAt: iso(detected),
    updatedAt: iso(Math.max(0, detected - int(rng, 0, 6))),
    ageDays: detected,
    autoFixable: rng() > 0.45,
    fixConfidence: int(rng, 40, 98),
    debtMinutes: int(rng, 20, 960),
    occurrences: int(rng, 1, 22),
    favorite: rng() > 0.85,
  } satisfies RemediationFinding;
});

export const findingById = (id: string) => findings.find((f) => f.id === id) ?? findings[0];

/* ------------------------------------------------------------- root cause */

function tree(f: RemediationFinding, rng: () => number): RootCauseNode {
  const leaf = (label: string, detail: string, kind: RootCauseNode["kind"]): RootCauseNode => ({
    id: `${f.id}-${label.slice(0, 8)}`,
    label,
    detail,
    kind,
    confidence: int(rng, 55, 96),
    children: [],
  });
  return {
    id: `${f.id}-symptom`,
    label: f.title,
    detail: `Observed in ${f.file}:${f.line}`,
    kind: "symptom",
    confidence: f.confidence,
    children: [
      {
        id: `${f.id}-cause`,
        label: `${f.category} introduced during refactor`,
        detail: "The change landed without a compensating guard or regression test.",
        kind: "cause",
        confidence: int(rng, 60, 92),
        children: [
          leaf("Missing validation layer", "Input crosses the boundary unchecked.", "root"),
          leaf("No automated coverage", "The path is not exercised by any suite.", "factor"),
        ],
      },
      {
        id: `${f.id}-cause-2`,
        label: "Shared utility drifted from its contract",
        detail: "Downstream callers still assume the previous behaviour.",
        kind: "cause",
        confidence: int(rng, 50, 88),
        children: [leaf("Implicit contract", "The helper has no runtime schema.", "factor")],
      },
    ],
  };
}

export function rootCause(id: string): RootCauseAnalysis {
  const f = findingById(id);
  const rng = mulberry(hash(`rc-${id}`));
  const risk: RiskLevel =
    f.severity === "critical" ? "critical" : f.severity === "high" ? "high" : f.severity === "medium" ? "moderate" : "low";
  return {
    findingId: f.id,
    why: `The ${f.module} module trusts an upstream value that is no longer guaranteed. ${f.category} became reachable when the validation step was moved behind a feature flag.`,
    how: `A request reaches ${f.file}:${f.line} where the value is consumed directly. Because no schema check runs first, the malformed state propagates into downstream calls.`,
    contributingFactors: [
      "Validation moved out of the request pipeline during the 2026.5 refactor",
      "No regression test covers the negative path",
      "Static analysis rule was suppressed for this directory",
      `${f.occurrences} similar occurrences share the same helper`,
    ],
    dependencies: ["@platform/http-client", "@platform/validation", `${f.module.toLowerCase()}-service`],
    risk,
    businessImpact: `Estimated ${int(rng, 2, 18)}% of ${f.module} sessions can hit this path, affecting conversion and support load.`,
    technicalImpact: `Increases coupling in ${f.module} and blocks the planned extraction of the ${f.category.toLowerCase()} boundary.`,
    estimatedCostUsd: int(rng, 400, 24_000),
    confidence: f.confidence,
    tree: tree(f, rng),
  };
}

/* -------------------------------------------------------------- diff/fix */

function buildDiff(f: RemediationFinding, variant: number): FixDiff {
  const before = [
    `export function resolve${f.module}(input: RequestInput) {`,
    `  const value = input.query.raw;`,
    `  // ${f.category}: value is consumed without validation`,
    `  return repository.execute(\`SELECT * FROM orders WHERE ref = '\${value}'\`);`,
    `}`,
  ];
  const afterVariants = [
    [
      `export function resolve${f.module}(input: RequestInput) {`,
      `  const value = requestSchema.parse(input.query).raw;`,
      `  return repository.execute("SELECT * FROM orders WHERE ref = @ref", { ref: value });`,
      `}`,
    ],
    [
      `export function resolve${f.module}(input: RequestInput) {`,
      `  const value = sanitize(input.query.raw);`,
      `  if (!isValidRef(value)) throw new BadRequestError("ref");`,
      `  return repository.execute("SELECT * FROM orders WHERE ref = @ref", { ref: value });`,
      `}`,
    ],
    [
      `export const resolve${f.module} = withValidation(requestSchema, (input) =>`,
      `  repository.execute("SELECT * FROM orders WHERE ref = @ref", { ref: input.raw }),`,
      `);`,
    ],
  ];
  const after = afterVariants[variant % afterVariants.length];
  const unified: DiffLine[] = [];
  before.forEach((text, i) => {
    const match = after.includes(text);
    unified.push({ type: match ? "context" : "removed", oldLine: i + 1, newLine: match ? i + 1 : undefined, text });
  });
  after.forEach((text, i) => {
    if (!before.includes(text)) unified.push({ type: "added", newLine: i + 1, text });
  });
  return {
    file: f.file,
    language: f.file.endsWith(".cs") ? "csharp" : "typescript",
    before: before.join("\n"),
    after: after.join("\n"),
    unified,
    additions: unified.filter((l) => l.type === "added").length,
    deletions: unified.filter((l) => l.type === "removed").length,
  };
}

const optionMeta = [
  {
    title: "Schema-validated parameterised query",
    approach: "Parse the request with the shared schema and bind parameters instead of interpolating.",
    pros: ["Removes the class of issue entirely", "Reuses the platform validation contract", "No new dependency"],
    cons: ["Requires updating three call sites", "Schema must be kept in sync with the API"],
    risk: "low" as RiskLevel,
    recommended: true,
  },
  {
    title: "Defensive sanitiser at the boundary",
    approach: "Sanitise and guard the value inline before it reaches the repository.",
    pros: ["Smallest diff", "Ships without touching shared code"],
    cons: ["Pattern must be repeated in every caller", "Easy to regress in future edits"],
    risk: "moderate" as RiskLevel,
    recommended: false,
  },
  {
    title: "Wrap the handler in a validation decorator",
    approach: "Extract the handler behind `withValidation` so every route inherits the guard.",
    pros: ["Systemic fix across the module", "Improves consistency"],
    cons: ["Larger blast radius", "Needs a coordinated release"],
    risk: "high" as RiskLevel,
    recommended: false,
  },
];

export function fixProposal(id: string): FixProposal {
  const f = findingById(id);
  const rng = mulberry(hash(`fix-${id}`));
  const options: FixOption[] = optionMeta.map((meta, i) => ({
    id: `${f.id}-option-${i + 1}`,
    title: meta.title,
    approach: meta.approach,
    pros: meta.pros,
    cons: meta.cons,
    risk: meta.risk,
    estimatedMinutes: [45, 20, 120][i],
    confidence: [f.fixConfidence, Math.max(40, f.fixConfidence - 12), Math.max(35, f.fixConfidence - 20)][i],
    recommended: meta.recommended,
    diff: buildDiff(f, i),
  }));
  return {
    id: `${f.id}-proposal`,
    findingId: f.id,
    title: `Fix proposal — ${f.title}`,
    summary: `Three candidate remediations were generated for ${f.key}. The recommended option removes the ${f.category.toLowerCase()} class of defect rather than masking the symptom.`,
    status: "proposed",
    approval: "pending",
    whySafer:
      "The recommended change moves validation to the request boundary, so every future caller inherits the guard. It preserves the public signature, adds no dependency, and is covered by the existing contract tests.",
    changeExplanations: [
      { file: f.file, change: "Parse the incoming payload with the shared schema", reason: "Rejects malformed input before it reaches persistence." },
      { file: f.file, change: "Bind query parameters instead of string interpolation", reason: "Removes the injection vector entirely." },
      { file: f.file.replace(/\.[^.]+$/, ".test.ts"), change: "Add a negative-path regression test", reason: "Prevents the defect from reappearing silently." },
    ],
    affectedComponents: [`${f.module}Service`, `${f.module}Controller`, "RequestSchema"],
    dependencies: ["@platform/validation", "@platform/http-client"],
    rollback:
      "Revert the single commit on the feature branch. No schema migration or data change is involved, so rollback is instant and stateless.",
    estimatedMinutes: 45,
    regressionRisk: f.severity === "critical" ? "moderate" : "low",
    options,
    selectedOptionId: options[0].id,
    updatedAt: iso(int(rng, 0, 4)),
  };
}

export function patchBundle(id: string, optionId?: string): PatchBundle {
  const f = findingById(id);
  const proposal = fixProposal(id);
  const option = proposal.options.find((o) => o.id === optionId) ?? proposal.options[0];
  const patch = [
    `diff --git a/${f.file} b/${f.file}`,
    `--- a/${f.file}`,
    `+++ b/${f.file}`,
    `@@ -${f.line},5 +${f.line},4 @@`,
    ...option.diff.unified.map((l) => `${l.type === "added" ? "+" : l.type === "removed" ? "-" : " "}${l.text}`),
  ].join("\n");
  return {
    findingId: f.id,
    proposalId: proposal.id,
    patch,
    commitMessage: `fix(${f.module.toLowerCase()}): ${f.title.toLowerCase()}\n\nResolves ${f.key}. ${option.approach}`,
    branchName: `fix/${f.key.toLowerCase()}-${f.category.toLowerCase().replace(/\s+/g, "-")}`,
    pullRequestTitle: `${f.key}: ${f.title}`,
    pullRequestBody: `## Summary\n${proposal.summary}\n\n## Why this fix\n${proposal.whySafer}\n\n## Risk\nRegression risk: ${proposal.regressionRisk}. Rollback: ${proposal.rollback}`,
    releaseNote: `Fixed ${f.category.toLowerCase()} in ${f.module} that could affect ${f.project}.`,
    reviewers: ["Marcus Reed", "Sofia Rossi"],
  };
}

/* ------------------------------------------------------- source explorer */

export function sourceTree(id: string): SourceNode {
  const f = findingById(id);
  const segments = f.file.split("/");
  const fileName = segments[segments.length - 1];
  const node = (
    name: string,
    kind: SourceNode["kind"],
    path: string,
    children?: SourceNode[],
    affected = false,
    line?: number,
  ): SourceNode => ({ id: `${f.id}-${path}`, name, kind, path, children, affected, line });

  return node(f.project.toLowerCase().replace(/\s+/g, "-"), "repository", "/", [
    node(segments.slice(0, -1).join("/") || "src", "folder", segments.slice(0, -1).join("/"), [
      node(fileName, "file", f.file, [
        node(`${f.module}Resolver`, "class", `${f.file}#${f.module}Resolver`, [
          node("resolve()", "method", `${f.file}#resolve`, [], true, f.line),
          node("validate()", "method", `${f.file}#validate`, [], false, f.line - 18),
        ]),
        node(`${f.module}Panel`, "component", `${f.file}#${f.module}Panel`, [
          node("useResolver()", "function", `${f.file}#useResolver`, [], false, f.line + 26),
        ]),
      ], true),
    ]),
  ]);
}

export function sourceFile(id: string, path: string): SourceFile {
  const f = findingById(id);
  const lines = Array.from({ length: 40 }, (_, i) => {
    const n = f.line - 12 + i;
    if (i === 12) return `  const value = input.query.raw; // ⚠ ${f.category}`;
    if (i === 13) return `  return repository.execute(\`SELECT * FROM orders WHERE ref = '\${value}'\`);`;
    if (i % 7 === 0) return `  // ${f.module} resolver — segment ${n}`;
    return `  const step${i} = pipeline.next(context, ${i});`;
  });
  return {
    path,
    language: path.endsWith(".cs") ? "csharp" : "typescript",
    content: lines.join("\n"),
    highlightFrom: f.line,
    highlightTo: f.line + 1,
    repository: f.project,
    branch: branches[hash(f.id) % branches.length],
    lastCommit: `${hash(f.id).toString(16).slice(0, 7)} — refactor ${f.module.toLowerCase()} pipeline`,
  };
}

/* ------------------------------------------------ verification/regression */

export function verificationRuns(id: string): VerificationRun[] {
  const f = findingById(id);
  const rng = mulberry(hash(`ver-${id}`));
  return Array.from({ length: 3 }, (_, i) => {
    const outcome = i === 0 ? (f.status === "resolved" ? "passed" : "needs-review") : i === 1 ? "failed" : "passed";
    return {
      id: `${f.id}-run-${i + 1}`,
      findingId: f.id,
      outcome,
      startedAt: iso(i * 3 + 1, 2),
      finishedAt: iso(i * 3 + 1, 1),
      triggeredBy: pick(rng, owners.slice(0, 5)),
      steps: [
        { id: `s1-${i}`, label: "Re-run static analysis", status: "passed", detail: "0 findings on the patched file", at: iso(i * 3 + 1, 2), durationMs: 4_200 },
        { id: `s2-${i}`, label: "Run affected unit tests", status: outcome === "failed" ? "failed" : "passed", detail: outcome === "failed" ? "2 assertions failed in pricing.spec" : "48 passed", at: iso(i * 3 + 1, 2), durationMs: 12_800 },
        { id: `s3-${i}`, label: "Run regression suite", status: outcome === "failed" ? "pending" : "passed", detail: "Checkout + Catalog suites", durationMs: 61_000 },
        { id: `s4-${i}`, label: "Verify finding resolution", status: outcome === "passed" ? "passed" : outcome === "failed" ? "pending" : "running", detail: "Rescan of the affected path" },
      ],
      before: [
        { label: "Severity", value: f.severity },
        { label: "Occurrences", value: String(f.occurrences) },
        { label: "p95 latency", value: `${int(rng, 900, 2200)}ms` },
        { label: "Coverage", value: `${int(rng, 42, 68)}%` },
      ],
      after: [
        { label: "Severity", value: outcome === "passed" ? "resolved" : f.severity },
        { label: "Occurrences", value: outcome === "passed" ? "0" : String(Math.max(1, f.occurrences - 3)) },
        { label: "p95 latency", value: `${int(rng, 180, 700)}ms` },
        { label: "Coverage", value: `${int(rng, 70, 94)}%` },
      ],
    } satisfies VerificationRun;
  });
}

export function regression(id: string): RegressionAnalysis {
  const f = findingById(id);
  const rng = mulberry(hash(`reg-${id}`));
  return {
    findingId: f.id,
    sideEffects: [
      { area: `${f.module} request pipeline`, likelihood: "moderate", detail: "Stricter validation may reject payloads that previously passed silently." },
      { area: "Reporting exports", likelihood: "low", detail: "Downstream consumers read the same projection." },
      { area: "Public API contract", likelihood: "low", detail: "Response shape is unchanged; only error codes widen." },
    ],
    affectedModules: [f.module, "Reporting", "Notifications"],
    requiredRetesting: [`${f.module} smoke suite`, "Checkout end-to-end", "Contract tests", "Accessibility sweep"],
    suggestedTestCases: [
      { id: `${f.id}-tc-1`, title: `Reject malformed ${f.category.toLowerCase()} payload`, type: "negative", automated: true },
      { id: `${f.id}-tc-2`, title: "Happy path preserves existing response", type: "regression", automated: true },
      { id: `${f.id}-tc-3`, title: "Error surfaces a 400 with a stable code", type: "contract", automated: false },
      { id: `${f.id}-tc-4`, title: "Load profile stays within p95 budget", type: "performance", automated: false },
    ],
    automationCoverage: int(rng, 48, 92),
    lastRunOutcome: verificationRuns(id)[0].outcome,
  };
}

/* ------------------------------------------------------------ risk/impact */

export function riskAnalysis(id: string): RiskAnalysis {
  const f = findingById(id);
  const rng = mulberry(hash(`risk-${id}`));
  const base = f.severity === "critical" ? 78 : f.severity === "high" ? 62 : f.severity === "medium" ? 44 : 22;
  const dim = (offset: number) => Math.max(4, Math.min(100, base + int(rng, -18, 18) + offset));
  const business = dim(0);
  const technical = dim(4);
  const security = dim(f.sourceModule === "security" ? 14 : -12);
  const performance = dim(f.sourceModule === "performance" ? 16 : -14);
  const seo = dim(f.sourceModule === "seo" ? 18 : -20);
  const accessibility = dim(f.sourceModule === "accessibility" ? 18 : -20);
  const compliance = dim(-6);
  const overall = Math.round((business + technical + security + performance + seo + accessibility + compliance) / 7);
  const level: RiskLevel = overall > 75 ? "critical" : overall > 58 ? "high" : overall > 38 ? "moderate" : overall > 18 ? "low" : "negligible";
  return {
    findingId: f.id,
    business,
    technical,
    security,
    performance,
    seo,
    accessibility,
    compliance,
    overall,
    level,
    narrative: `Overall risk is ${level}. The dominant driver is ${
      security >= Math.max(business, technical, performance) ? "security exposure" : "technical coupling"
    } in ${f.module}, amplified by ${f.occurrences} repeat occurrences over ${f.ageDays} days.`,
  };
}

export function impact(id: string): ImpactAnalysis {
  const f = findingById(id);
  const rng = mulberry(hash(`imp-${id}`));
  const components = [`${f.module}Service`, `${f.module}Controller`, `${f.module}Panel`, "RequestSchema", "HttpClient"];
  return {
    findingId: f.id,
    filesAffected: int(rng, 1, 14),
    componentsAffected: components,
    usersImpacted: int(rng, 120, 48_000),
    performanceImpact: `Adds ~${int(rng, 1, 9)}ms per request for schema parsing; removes a ${int(rng, 40, 300)}ms retry loop on failure.`,
    releaseImpact: `Fits the ${branches[hash(f.id) % branches.length]} train; no migration, no feature flag required.`,
    graph: {
      nodes: components.map((c) => ({ id: c, label: c, kind: c.endsWith("Panel") ? "component" : c.endsWith("Service") ? "service" : "module" })),
      edges: [
        { from: `${f.module}Panel`, to: `${f.module}Service`, kind: "calls" },
        { from: `${f.module}Service`, to: "HttpClient", kind: "calls" },
        { from: `${f.module}Controller`, to: `${f.module}Service`, kind: "calls" },
        { from: `${f.module}Controller`, to: "RequestSchema", kind: "imports" },
        { from: `${f.module}Service`, to: "RequestSchema", kind: "imports" },
      ],
    },
  };
}

export function related(id: string): RelatedFindings {
  const f = findingById(id);
  const same = findings.filter((x) => x.id !== f.id);
  return {
    findingId: f.id,
    duplicates: same.filter((x) => x.category === f.category).slice(0, 3),
    connected: same.filter((x) => x.module === f.module).slice(0, 4),
    rootCauseGroup: {
      id: `group-${f.category.toLowerCase().replace(/\s+/g, "-")}`,
      label: `${f.category} — shared validation boundary`,
      findings: same.filter((x) => x.category === f.category).slice(0, 5),
    },
    repeated: [
      { pattern: `${f.category} in ${f.module}`, count: f.occurrences, lastSeen: f.updatedAt },
      { pattern: "Unvalidated request payload", count: 11, lastSeen: iso(4) },
      { pattern: "Missing negative-path test", count: 7, lastSeen: iso(9) },
    ],
    historical: [
      { id: "hist-1", title: `${f.category} resolved in Nimbus API`, resolvedAt: iso(64), resolution: "Introduced shared request schema" },
      { id: "hist-2", title: `${f.module} boundary hardening`, resolvedAt: iso(120), resolution: "Added validation decorator" },
    ],
  };
}

/* ------------------------------------------------------------ explanations */

const audienceTone: Record<ExplanationAudience, { headline: string; tone: string }> = {
  developer: { headline: "What to change and why", tone: "Precise, code-level and actionable." },
  "qa-engineer": { headline: "How to reproduce and verify", tone: "Focused on reproduction steps and coverage." },
  "security-engineer": { headline: "Exposure, exploitability and controls", tone: "Threat-centric with control mapping." },
  "tech-lead": { headline: "Scope, sequencing and trade-offs", tone: "Planning-oriented with effort and risk." },
  "product-owner": { headline: "User impact and delivery cost", tone: "Outcome-oriented, minimal jargon." },
  "client-summary": { headline: "Plain-language status summary", tone: "Non-technical, reassuring, concrete." },
};

export function explanation(id: string, audience: ExplanationAudience): AiExplanation {
  const f = findingById(id);
  const rc = rootCause(id);
  const risk = riskAnalysis(id);
  const proposal = fixProposal(id);
  const meta = audienceTone[audience];
  return {
    findingId: f.id,
    audience,
    headline: `${meta.headline} — ${f.key}`,
    what: `${f.title}. Detected by the ${f.sourceModule} analyzer in ${f.file} at line ${f.line} with ${f.confidence}% confidence.`,
    why: rc.why,
    where: `${f.project} › ${f.module} › ${f.file}:${f.line} (${f.analyzer}).`,
    howDangerous: `Severity ${f.severity}, overall risk score ${risk.overall}/100 (${risk.level}). ${risk.narrative}`,
    whoIsAffected: `Approximately ${impact(id).usersImpacted.toLocaleString()} users of ${f.project}, plus the ${f.module} on-call rotation. ${meta.tone}`,
    howToFix: proposal.options[0].approach,
    whyThisFix: proposal.whySafer,
    alternatives: proposal.options.slice(1).map((o) => `${o.title} — ${o.approach} (risk: ${o.risk})`),
    readingTimeMinutes: audience === "client-summary" ? 1 : 3,
    generatedAt: iso(0, 2),
  };
}

/* ------------------------------------------------------------- dashboards */

export function roadmap(): RoadmapPhase[] {
  const order: { title: string; match: (f: RemediationFinding) => boolean; rationale: string }[] = [
    { title: "Critical security", match: (f) => f.sourceModule === "security" && f.severity === "critical", rationale: "Exploitable exposure blocks the release gate." },
    { title: "Authentication & authorization", match: (f) => ["Broken Auth", "Secret Exposure"].includes(f.category), rationale: "Identity defects compound every other risk." },
    { title: "Performance", match: (f) => f.sourceModule === "performance", rationale: "Latency regressions degrade conversion immediately." },
    { title: "SEO", match: (f) => f.sourceModule === "seo", rationale: "Indexation issues take weeks to recover once shipped." },
    { title: "Accessibility", match: (f) => f.sourceModule === "accessibility", rationale: "Compliance obligation with a fixed remediation window." },
    { title: "Low priority improvements", match: (f) => f.severity === "low" || f.severity === "info", rationale: "Batch into the next maintenance sprint." },
  ];
  return order.map((phase, i) => {
    const matched = findings.filter(phase.match);
    return {
      id: `phase-${i + 1}`,
      order: i + 1,
      title: phase.title,
      rationale: phase.rationale,
      findingIds: matched.map((f) => f.id),
      findingCount: matched.length,
      severity: (matched[0]?.severity ?? "medium") as Severity,
      estimatedHours: Math.round(matched.reduce((s, f) => s + f.debtMinutes, 0) / 60),
      blockedBy: i === 0 ? undefined : order[i - 1].title,
    } satisfies RoadmapPhase;
  });
}

export const settings: RemediationSettings = {
  aiPolicies: {
    autoGenerateFixes: true,
    autoExplain: true,
    minConfidenceToSuggest: 70,
    model: "platform-remediation-v3",
    allowAutoFixCategories: ["Metadata", "Alt Text", "Dead Code", "Duplication"],
  },
  remediationPolicies: {
    requireVerification: true,
    requireRegressionCheck: true,
    slaHoursCritical: 24,
    slaHoursHigh: 72,
    defaultOwner: "Marcus Reed",
  },
  riskThresholds: { block: 75, review: 55, warn: 35 },
  approvalRules: { minApprovers: 2, securityApprovalRequired: true, approverRoles: ["Tech Lead", "Security Engineer"] },
  reviewPolicies: { reviewWindowHours: 48, allowSelfApproval: false, escalateAfterHours: 24 },
};

export const learning: LearningEntry[] = Array.from({ length: 28 }, (_, i) => {
  const rng = mulberry(hash(`learn-${i}`));
  const f = findings[i * 3 % findings.length];
  const kind = pick(rng, ["fixed-issue", "lesson", "best-practice", "knowledge", "ai-recommendation"] as const);
  return {
    id: `learning-${i + 1}`,
    title:
      kind === "best-practice"
        ? `Always validate at the boundary — ${f.module}`
        : kind === "lesson"
          ? `Lesson learned: ${f.category.toLowerCase()} regressions repeat without tests`
          : `${f.category} resolved in ${f.project}`,
    kind,
    category: f.category,
    summary: `${f.category} in ${f.module} was resolved by moving validation to the request boundary and adding a negative-path regression test.`,
    body: `### Context\n${f.description}\n\n### Resolution\nThe team introduced a shared request schema and bound query parameters. Verification re-ran the affected suites and confirmed zero occurrences.\n\n### Takeaway\nGuard the boundary once, not every call site.`,
    tags: [f.category, f.module, f.sourceModule],
    author: pick(rng, owners.slice(0, 5)),
    createdAt: iso(int(rng, 5, 200)),
    usefulness: int(rng, 55, 99),
    relatedFindingId: f.id,
  } satisfies LearningEntry;
});

export const history: RemediationHistoryEntry[] = Array.from({ length: 60 }, (_, i) => {
  const rng = mulberry(hash(`hist-${i}`));
  const f = findings[(i * 7) % findings.length];
  return {
    id: `history-${i + 1}`,
    findingId: f.id,
    findingTitle: f.title,
    action: pick(rng, [
      "Fix proposal generated",
      "Fix accepted",
      "Fix rejected",
      "Verification re-run",
      "Regression check completed",
      "Owner reassigned",
      "Status changed to resolved",
    ]),
    actor: pick(rng, owners.slice(0, 5)),
    at: iso(int(rng, 0, 60), int(rng, 0, 20)),
    outcome: pick(rng, ["success", "success", "success", "reverted", "rejected"] as const),
    note: `${f.key} — ${f.module}`,
  } satisfies RemediationHistoryEntry;
});

export const reports: RemediationReport[] = (
  ["developer", "security", "executive", "root-cause", "technical-debt", "fix-progress", "regression"] as const
).flatMap((kind, i) =>
  Array.from({ length: 3 }, (_, j) => {
    const rng = mulberry(hash(`rep-${kind}-${j}`));
    return {
      id: `report-${kind}-${j + 1}`,
      kind,
      title: `${kind.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} Report — Week ${34 - j}`,
      description: `Consolidated ${kind.replace(/-/g, " ")} view across ${projects.length} projects and ${findings.length} findings.`,
      generatedAt: iso(j * 7 + i),
      generatedBy: pick(rng, owners.slice(0, 5)),
      format: pick(rng, ["pdf", "xlsx", "csv"] as const),
      sizeKb: int(rng, 120, 4_800),
      sections: ["Summary", "Findings", "Root causes", "Fix progress", "Risk", "Appendix"],
    } satisfies RemediationReport;
  }),
);
