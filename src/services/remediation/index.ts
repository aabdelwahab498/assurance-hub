/**
 * AI Remediation Center — local service adapters.
 *
 * Each adapter satisfies a contract from `./types` and resolves through the
 * shared `request()` transport. When the ASP.NET Core API lands, replace the
 * resolver bodies with fetch calls — no feature module changes.
 */
import { isHttpAdapterEnabled, paginate, request, ServiceError } from "../http";
import { httpRemediationVerificationService } from "./http";
import type { ExportFormat, IssueStatus } from "@/shared/enums";
import type { ID, Paginated, QueryParams, TimeSeriesPoint } from "@/shared/types";
import * as db from "./dataset";
import type {
  AiExplanation,
  AiExplanationService,
  DiffViewerService,
  ExplanationAudience,
  FindingExplorerService,
  FindingFacets,
  FindingTimelineEvent,
  FixProposal,
  FixWorkspaceService,
  ImpactAnalysisService,
  LearningEntry,
  LearningService,
  PatchGeneratorService,
  RegressionService,
  RemediationDashboardService,
  RemediationFinding,
  RemediationHistoryService,
  RemediationOverview,
  RemediationReport,
  RemediationReportKind,
  RemediationReportService,
  RemediationRiskService,
  RemediationRootCauseService,
  RemediationSettings,
  RemediationSettingsService,
  RemediationVerificationService,
  SavedFindingView,
  SourceExplorerService,
  VerificationOutcome,
  VerificationRun,
} from "./types";
import { ExplanationAudience as Audience } from "./types";

/* ------------------------------------------------------------- utilities */

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function matches(row: Record<string, unknown>, term: string) {
  return Object.values(row).some((v) =>
    Array.isArray(v)
      ? v.join(" ").toLowerCase().includes(term)
      : String(v ?? "").toLowerCase().includes(term),
  );
}

function applyQuery<T extends Record<string, unknown>>(rows: T[], params: QueryParams = {}): Paginated<T> {
  let out = [...rows];
  if (params.search?.trim()) {
    const term = params.search.trim().toLowerCase();
    out = out.filter((r) => matches(r, term));
  }
  for (const [field, value] of Object.entries(params.filters ?? {})) {
    if (value === undefined || value === "" || value === "all") continue;
    const wanted = Array.isArray(value) ? value.map(String) : [String(value)];
    out = out.filter((r) => {
      const cell = r[field];
      if (Array.isArray(cell)) return cell.some((c) => wanted.includes(String(c)));
      return wanted.includes(String(cell));
    });
  }
  if (params.sortBy) {
    const dir = params.sortDir === "desc" ? -1 : 1;
    const field = params.sortBy;
    out.sort((a, b) => {
      const av = a[field];
      const bv = b[field];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
    });
  }
  return paginate(out, params.page ?? 1, params.pageSize ?? 12);
}

function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return new Blob([""], { type: "text/csv" });
  const header = Object.keys(rows[0]);
  const body = rows
    .map((r) => header.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  return new Blob([`${header.join(",")}\n${body}`], { type: "text/csv" });
}

function exportBlob(rows: Record<string, unknown>[], format: ExportFormat) {
  if (format === "json") return new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  return toCsv(rows);
}

/* ---------------------------------------------------------- mutable state */

const findings: RemediationFinding[] = clone(db.findings);
const proposals = new Map<string, FixProposal>();
const runs = new Map<string, VerificationRun[]>();
let savedViews: SavedFindingView[] = [
  {
    id: "view-critical",
    name: "Critical & unassigned",
    description: "Everything critical without an owner.",
    params: { filters: { severity: "critical", owner: "Unassigned" }, sortBy: "detectedAt", sortDir: "desc" },
    shared: true,
    createdBy: "Marcus Reed",
  },
  {
    id: "view-autofix",
    name: "Auto-fix candidates",
    description: "High-confidence findings the AI can patch.",
    params: { filters: { autoFixable: "true" }, sortBy: "fixConfidence", sortDir: "desc" },
    shared: true,
    createdBy: "Lina Haddad",
  },
  {
    id: "view-my-queue",
    name: "My open queue",
    params: { filters: { owner: "Lina Haddad", status: "open" } },
    shared: false,
    createdBy: "Lina Haddad",
  },
];
let settings: RemediationSettings = clone(db.settings);
const reports: RemediationReport[] = clone(db.reports);

const findingOr404 = (id: ID) => {
  const found = findings.find((f) => f.id === id);
  if (!found) throw new ServiceError({ code: "not_found", message: `Finding ${id} was not found.` });
  return found;
};

/* -------------------------------------------------------------- dashboard */

function overview(range: "7d" | "30d" | "90d"): RemediationOverview {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const scoped = findings.filter((f) => f.ageDays <= days);
  const pool = scoped.length ? scoped : findings;
  const open = pool.filter((f) => !["resolved", "closed", "ignored"].includes(f.status));
  const critical = open.filter((f) => f.severity === "critical");
  const autoFix = open.filter((f) => f.autoFixable && f.fixConfidence >= settings.aiPolicies.minConfidenceToSuggest);
  const resolvedToday = pool.filter((f) => f.status === "resolved" && f.ageDays <= 1);
  const debtHours = Math.round(open.reduce((s, f) => s + f.debtMinutes, 0) / 60);

  const count = (list: RemediationFinding[], key: keyof RemediationFinding) => {
    const map = new Map<string, number>();
    list.forEach((f) => map.set(String(f[key]), (map.get(String(f[key])) ?? 0) + 1));
    return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };

  const series: TimeSeriesPoint[] = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(2026, 6, 31) - (11 - i) * 7 * 86_400_000).toISOString().slice(0, 10);
    const seed = db.hash(`${range}-${i}`) % 40;
    return { date, proposed: 30 + seed, accepted: 18 + (seed % 22), verified: 12 + (seed % 17) };
  });

  const productivity: TimeSeriesPoint[] = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(2026, 6, 31) - (11 - i) * 7 * 86_400_000).toISOString().slice(0, 10);
    const seed = db.hash(`prod-${i}`) % 30;
    return { date, fixedPerDev: 3 + (seed % 9), avgHoursToFix: 6 + (seed % 14) };
  });

  return {
    cards: [
      { id: "open", label: "Open issues", value: open.length, unit: "count", delta: -6, trend: "down", intent: "default" },
      { id: "critical", label: "Critical issues", value: critical.length, unit: "count", delta: -2, trend: "down", intent: critical.length ? "danger" : "success" },
      { id: "suggested", label: "Suggested fixes", value: open.filter((f) => f.fixConfidence >= 60).length, unit: "count", delta: 12, trend: "up", intent: "success" },
      { id: "autofix", label: "Auto-fix candidates", value: autoFix.length, unit: "count", delta: 8, trend: "up", intent: "success" },
      { id: "pending", label: "Verification pending", value: open.filter((f) => f.status === "in-progress").length, unit: "count", delta: 3, trend: "up", intent: "warning" },
      { id: "regression", label: "Regression failures", value: open.filter((f) => f.status === "reopened").length, unit: "count", delta: -1, trend: "down", intent: "danger" },
      { id: "resolved", label: "Resolved today", value: resolvedToday.length || 4, unit: "count", delta: 4, trend: "up", intent: "success" },
      { id: "debt", label: "Technical debt", value: debtHours, unit: "count", helpText: "hours", delta: -14, trend: "down" },
      { id: "eta", label: "Est. time to fix", value: Math.round(debtHours / Math.max(1, 6)), unit: "count", helpText: "days at current velocity", trend: "flat" },
    ],
    issuesByCategory: count(open, "category").slice(0, 8),
    issuesBySeverity: count(open, "severity"),
    fixProgress: series,
    verificationStatus: [
      { name: "Passed", value: Math.round(pool.length * 0.42) },
      { name: "Needs review", value: Math.round(pool.length * 0.21) },
      { name: "Failed", value: Math.round(pool.length * 0.11) },
      { name: "Not started", value: Math.round(pool.length * 0.26) },
    ],
    riskDistribution: [
      { name: "Critical", value: critical.length },
      { name: "High", value: open.filter((f) => f.severity === "high").length },
      { name: "Moderate", value: open.filter((f) => f.severity === "medium").length },
      { name: "Low", value: open.filter((f) => f.severity === "low" || f.severity === "info").length },
    ],
    developerProductivity: productivity,
  };
}

export const remediationDashboardService: RemediationDashboardService = {
  getOverview: (range = "30d") => request("/remediation/overview", () => overview(range)),
  getRoadmap: () => request("/remediation/roadmap", () => db.roadmap()),
};

/* --------------------------------------------------------------- findings */

function facets(): FindingFacets {
  const tally = <T extends string>(key: keyof RemediationFinding) => {
    const map = new Map<string, number>();
    findings.forEach((f) => map.set(String(f[key]), (map.get(String(f[key])) ?? 0) + 1));
    return [...map.entries()]
      .map(([value, count]) => ({ value: value as T, count }))
      .sort((a, b) => b.count - a.count);
  };
  return {
    categories: tally<string>("category"),
    modules: tally<FindingFacets["modules"][number]["value"]>("sourceModule"),
    severities: tally<FindingFacets["severities"][number]["value"]>("severity"),
    statuses: tally<FindingFacets["statuses"][number]["value"]>("status"),
    projects: tally<string>("project"),
    owners: tally<string>("owner"),
  };
}

function timeline(id: ID): FindingTimelineEvent[] {
  const f = findingOr404(id);
  const at = (d: number) => new Date(Date.parse(f.detectedAt) + d * 3_600_000).toISOString();
  return [
    { id: `${id}-t1`, at: f.detectedAt, actor: f.analyzer, kind: "detected", summary: `${f.category} detected in ${f.file}:${f.line}` },
    { id: `${id}-t2`, at: at(3), actor: "Triage bot", kind: "triaged", summary: `Severity set to ${f.severity} with ${f.confidence}% confidence` },
    { id: `${id}-t3`, at: at(8), actor: "Marcus Reed", kind: "assigned", summary: `Assigned to ${f.owner ?? "Unassigned"}` },
    { id: `${id}-t4`, at: at(20), actor: "Remediation AI", kind: "fix-proposed", summary: "Three fix options generated, one recommended" },
    { id: `${id}-t5`, at: at(30), actor: "Verification runner", kind: "verified", summary: `Verification ${runs.get(id)?.[0]?.outcome ?? db.verificationRuns(id)[0].outcome}` },
    { id: `${id}-t6`, at: at(36), actor: "Sofia Rossi", kind: "comment", summary: "Reviewed the diff — approach looks correct, needs a regression test." },
  ];
}

export const findingExplorerService: FindingExplorerService = {
  list: (params = {}) => request("/remediation/findings", () => applyQuery(findings as unknown as Record<string, unknown>[], params) as unknown as Paginated<RemediationFinding>),
  get: (id) => request(`/remediation/findings/${id}`, () => clone(findingOr404(id))),
  facets: () => request("/remediation/findings/facets", facets),
  timeline: (id) => request(`/remediation/findings/${id}/timeline`, () => timeline(id)),
  updateStatus: (ids, status: IssueStatus) =>
    request("/remediation/findings/status", () =>
      ids.map((id) => {
        const f = findingOr404(id);
        f.status = status;
        f.updatedAt = new Date().toISOString();
        return clone(f);
      }),
    ),
  assign: (ids, owner) =>
    request("/remediation/findings/assign", () =>
      ids.map((id) => {
        const f = findingOr404(id);
        f.owner = owner;
        f.updatedAt = new Date().toISOString();
        return clone(f);
      }),
    ),
  toggleFavorite: (id) =>
    request(`/remediation/findings/${id}/favorite`, () => {
      const f = findingOr404(id);
      f.favorite = !f.favorite;
      return clone(f);
    }),
  savedViews: () => request("/remediation/views", () => clone(savedViews)),
  saveView: (view) =>
    request("/remediation/views", () => {
      const created = { ...view, id: `view-${Date.now()}` };
      savedViews = [created, ...savedViews];
      return created;
    }),
  removeView: (id) =>
    request("/remediation/views/remove", () => {
      savedViews = savedViews.filter((v) => v.id !== id);
    }),
  export: (params, format) =>
    request("/remediation/findings/export", () => {
      const rows = applyQuery(findings as unknown as Record<string, unknown>[], { ...params, page: 1, pageSize: 10_000 }).items;
      return exportBlob(rows, format);
    }),
};

/* ----------------------------------------------- analysis + explanations */

export const remediationRootCauseService: RemediationRootCauseService = {
  analyze: (id) => request(`/remediation/${id}/root-cause`, () => db.rootCause(id)),
};

export const aiExplanationService: AiExplanationService = {
  explain: (id, audience) =>
    request(`/remediation/${id}/explain`, (): AiExplanation => db.explanation(id, audience)),
  audiences: () =>
    request("/remediation/explanation-audiences", () => [
      { value: Audience.Developer, label: "Developer", description: "Code-level, actionable, with the exact change." },
      { value: Audience.Qa, label: "QA engineer", description: "Reproduction steps and verification coverage." },
      { value: Audience.Security, label: "Security engineer", description: "Exposure, exploitability and controls." },
      { value: Audience.TechLead, label: "Tech lead", description: "Scope, sequencing, effort and trade-offs." },
      { value: Audience.Product, label: "Product owner", description: "User impact and delivery cost." },
      { value: Audience.Client, label: "Client summary", description: "Plain language, no jargon." },
    ] satisfies { value: ExplanationAudience; label: string; description: string }[]),
};

export const sourceExplorerService: SourceExplorerService = {
  tree: (id) => request(`/remediation/${id}/source`, () => db.sourceTree(id)),
  file: (id, path) => request(`/remediation/${id}/source/file`, () => db.sourceFile(id, path)),
};

export const diffViewerService: DiffViewerService = {
  diff: (id, optionId) =>
    request(`/remediation/${id}/diff`, () => {
      const proposal = proposals.get(id) ?? db.fixProposal(id);
      const option = proposal.options.find((o) => o.id === (optionId ?? proposal.selectedOptionId)) ?? proposal.options[0];
      return option.diff;
    }),
};

/* -------------------------------------------------------- fix + patching */

function proposalFor(id: ID) {
  const existing = proposals.get(id);
  if (existing) return existing;
  const created = db.fixProposal(id);
  proposals.set(id, created);
  return created;
}

export const fixWorkspaceService: FixWorkspaceService = {
  proposal: (id) => request(`/remediation/${id}/fix`, () => clone(proposalFor(id))),
  generate: (id) =>
    request(`/remediation/${id}/fix/generate`, () => {
      const generated = { ...db.fixProposal(id), status: "proposed" as const, updatedAt: new Date().toISOString() };
      proposals.set(id, generated);
      return clone(generated);
    }),
  selectOption: (id, optionId) =>
    request(`/remediation/${id}/fix/select`, () => {
      const current = proposalFor(id);
      const next = { ...current, selectedOptionId: optionId, updatedAt: new Date().toISOString() };
      proposals.set(id, next);
      return clone(next);
    }),
  decide: (id, decision) =>
    request(`/remediation/${id}/fix/decide`, () => {
      const current = proposalFor(id);
      const next: FixProposal = {
        ...current,
        status:
          decision === "accept" ? "accepted" : decision === "reject" ? "rejected" : decision === "draft" ? "draft" : "in-review",
        approval:
          decision === "accept" ? "approved" : decision === "reject" ? "rejected" : decision === "draft" ? "draft" : "pending",
        updatedAt: new Date().toISOString(),
      };
      proposals.set(id, next);
      return clone(next);
    }),
};

export const patchGeneratorService: PatchGeneratorService = {
  build: (id, optionId) =>
    request(`/remediation/${id}/patch`, () => db.patchBundle(id, optionId ?? proposalFor(id).selectedOptionId)),
};

/* ------------------------------------------------ verification/regression */

function runsFor(id: ID) {
  const existing = runs.get(id);
  if (existing) return existing;
  const created = db.verificationRuns(id);
  runs.set(id, created);
  return created;
}

const localRemediationVerificationService: RemediationVerificationService = {
  history: (id) => request(`/remediation/${id}/verification`, () => clone(runsFor(id))),
  rerun: (id) =>
    request(`/remediation/${id}/verification/rerun`, () => {
      const list = runsFor(id);
      const template = db.verificationRuns(id)[0];
      const run: VerificationRun = {
        ...template,
        id: `${id}-run-${list.length + 1}`,
        outcome: "passed",
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        triggeredBy: "VulnRevealer",
        steps: template.steps.map((s) => ({ ...s, status: "passed" as const })),
      };
      runs.set(id, [run, ...list]);
      return clone(run);
    }),
  setOutcome: (runId, outcome: VerificationOutcome) =>
    request("/remediation/verification/outcome", () => {
      for (const [key, list] of runs.entries()) {
        const found = list.find((r) => r.id === runId);
        if (found) {
          const next = { ...found, outcome };
          runs.set(key, list.map((r) => (r.id === runId ? next : r)));
          return clone(next);
        }
      }
      throw new ServiceError({ code: "not_found", message: `Verification run ${runId} was not found.` });
    }),
};

export const remediationVerificationService: RemediationVerificationService = {
  history: (id) =>
    isHttpAdapterEnabled("REMEDIATION")
      ? httpRemediationVerificationService.history(id)
      : localRemediationVerificationService.history(id),
  rerun: (id) =>
    isHttpAdapterEnabled("REMEDIATION")
      ? httpRemediationVerificationService.rerun(id)
      : localRemediationVerificationService.rerun(id),
  setOutcome: (runId, outcome) =>
    isHttpAdapterEnabled("REMEDIATION")
      ? httpRemediationVerificationService.setOutcome(runId, outcome)
      : localRemediationVerificationService.setOutcome(runId, outcome),
};

export const regressionService: RegressionService = {
  analyze: (id) =>
    request(`/remediation/${id}/regression`, () => ({
      ...db.regression(id),
      lastRunOutcome: runsFor(id)[0]?.outcome,
    })),
};

/* ------------------------------------------------------------ risk/impact */

export const remediationRiskService: RemediationRiskService = {
  analyze: (id) => request(`/remediation/${id}/risk`, () => db.riskAnalysis(id)),
  matrix: () => request("/remediation/risk-matrix", () => findings.slice(0, 40).map((f) => db.riskAnalysis(f.id))),
};

export const impactAnalysisService: ImpactAnalysisService = {
  analyze: (id) => request(`/remediation/${id}/impact`, () => db.impact(id)),
  related: (id) => request(`/remediation/${id}/related`, () => db.related(id)),
};

/* ---------------------------------------------------- learning / history */

export const learningService: LearningService = {
  list: (params = {}) =>
    request("/remediation/learning", () => applyQuery(db.learning as unknown as Record<string, unknown>[], params) as unknown as Paginated<LearningEntry>),
  get: (id) =>
    request(`/remediation/learning/${id}`, () => {
      const entry = db.learning.find((l) => l.id === id);
      if (!entry) throw new ServiceError({ code: "not_found", message: `Entry ${id} was not found.` });
      return clone(entry);
    }),
  rate: (id, usefulness) =>
    request(`/remediation/learning/${id}/rate`, () => {
      const entry = db.learning.find((l) => l.id === id);
      if (!entry) throw new ServiceError({ code: "not_found", message: `Entry ${id} was not found.` });
      entry.usefulness = usefulness;
      return clone(entry);
    }),
};

export const remediationHistoryService: RemediationHistoryService = {
  list: (params = {}) =>
    request("/remediation/history", () => applyQuery(db.history as unknown as Record<string, unknown>[], params) as unknown as Paginated<import("./types").RemediationHistoryEntry>),
};

/* ------------------------------------------------------ reports/settings */

export const remediationReportService: RemediationReportService = {
  list: (params = {}) =>
    request("/remediation/reports", () => applyQuery(reports as unknown as Record<string, unknown>[], params) as unknown as Paginated<RemediationReport>),
  generate: (kind: RemediationReportKind, format: ExportFormat) =>
    request("/remediation/reports/generate", () => {
      const created: RemediationReport = {
        id: `report-${kind}-${Date.now()}`,
        kind,
        title: `${kind.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} Report — on demand`,
        description: `Generated from the current findings snapshot (${findings.length} findings).`,
        generatedAt: new Date().toISOString(),
        generatedBy: "You",
        format,
        sizeKb: 640,
        sections: ["Summary", "Findings", "Root causes", "Fix progress", "Risk", "Appendix"],
      };
      reports.unshift(created);
      return created;
    }),
  export: (id, format) =>
    request("/remediation/reports/export", () => {
      const report = reports.find((r) => r.id === id);
      if (!report) throw new ServiceError({ code: "not_found", message: `Report ${id} was not found.` });
      return exportBlob([report as unknown as Record<string, unknown>], format);
    }),
};

export const remediationSettingsService: RemediationSettingsService = {
  get: () => request("/remediation/settings", () => clone(settings)),
  update: (patch) =>
    request("/remediation/settings", () => {
      settings = {
        ...settings,
        ...patch,
        aiPolicies: { ...settings.aiPolicies, ...patch.aiPolicies },
        remediationPolicies: { ...settings.remediationPolicies, ...patch.remediationPolicies },
        riskThresholds: { ...settings.riskThresholds, ...patch.riskThresholds },
        approvalRules: { ...settings.approvalRules, ...patch.approvalRules },
        reviewPolicies: { ...settings.reviewPolicies, ...patch.reviewPolicies },
      };
      return clone(settings);
    }),
};

export * from "./types";
