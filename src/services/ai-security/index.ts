/**
 * AI Security Intelligence — local service adapters.
 *
 * Each adapter satisfies a contract from `./types` and resolves through the
 * shared `request()` transport. When the ASP.NET Core API lands, replace the
 * resolver bodies with fetch calls — feature modules never change.
 */
import { paginate, request, ServiceError } from "../http";
import { registerServices } from "@/shared/services";
import type { ApprovalStatus, ExportFormat, RiskLevel } from "@/shared/enums";
import type { ID, Paginated, QueryParams, TimeSeriesPoint } from "@/shared/types";
import * as db from "./dataset";
import { confidenceBand } from "./dataset";
import type {
  AiActivity,
  AiDashboardService,
  AiEvidence,
  AiFinding,
  AiFindingService,
  AiInvestigation,
  AiNote,
  AiNotificationRule,
  AiProviderConfig,
  AiRecommendation,
  AiRemediationService,
  AiReportService,
  AiSettingsService,
  AiThresholds,
  AiTimelineService,
  AttackChain,
  AttackChainService,
  DeveloperArtifactKind,
  DeveloperAssistantService,
  EvidenceExplorerService,
  ExecutiveArtifactKind,
  ExecutiveAssistantService,
  GeneratedArtifact,
  InvestigationService,
  InvestigationStatus,
  KnowledgeArticle,
  KnowledgeService,
  KnowledgeSource,
  RecommendationService,
  RemediationPlan,
  RiskMatrix,
  RiskMatrixService,
  RootCauseService,
  SavedView,
  ThreatModelService,
} from "./types";

/* ------------------------------------------------------------- utilities */

function textOf(value: unknown): string {
  if (Array.isArray(value)) return value.join(" ");
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.value === "number") return String(record.value);
    return "";
  }
  return String(value ?? "");
}

function numberOf(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (value && typeof value === "object" && typeof (value as { value?: unknown }).value === "number") {
    return (value as { value: number }).value;
  }
  return undefined;
}

function applyQuery<T extends object>(
  items: T[],
  params: QueryParams = {},
  searchKeys: (keyof T)[] = [],
  filterKeys: (keyof T)[] = [],
) {
  let out = [...items];
  const q = params.search?.trim().toLowerCase();
  if (q) {
    out = out.filter((item) =>
      searchKeys.map((k) => textOf(item[k])).join(" ").toLowerCase().includes(q),
    );
  }
  for (const key of filterKeys) {
    const raw = params.filters?.[key as string];
    if (raw === undefined || raw === "" || raw === "all") continue;
    const allowed = (Array.isArray(raw) ? raw : [raw]).map(String);
    out = out.filter((item) => allowed.includes(textOf(item[key])));
  }
  if (params.sortBy) {
    const dir = params.sortDir === "desc" ? -1 : 1;
    const key = params.sortBy as keyof T;
    out.sort((a, b) => {
      const an = numberOf(a[key]);
      const bn = numberOf(b[key]);
      if (an !== undefined && bn !== undefined) return (an - bn) * dir;
      return textOf(a[key]).localeCompare(textOf(b[key])) * dir;
    });
  }
  return out;
}

function page<T>(items: T[], params: QueryParams = {}): Paginated<T> {
  return paginate(items, params.page ?? 1, params.pageSize ?? 25);
}

function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return new Blob([""], { type: "text/csv" });
  const header = Object.keys(rows[0]);
  const body = rows
    .map((r) => header.map((h) => `"${textOf(r[h]).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  return new Blob([`${header.join(",")}\n${body}`], { type: "text/csv" });
}

function notFound(entity: string, id: ID): never {
  throw new ServiceError({ code: "not_found", message: `${entity} "${id}" was not found.` });
}

function counted<T extends string>(values: T[]) {
  const map = new Map<T, number>();
  for (const value of values) map.set(value, (map.get(value) ?? 0) + 1);
  return [...map.entries()].map(([value, count]) => ({ value: String(value), count }));
}

/* ---------------------------------------------------------- mutable state */

const investigations = [...db.investigations];
const findings = [...db.aiFindings];
const recommendations = [...db.recommendations];
const plans = [...db.remediationPlans];
const articles = [...db.knowledgeArticles];
const views: SavedView[] = [...db.savedViews];
const settings = structuredClone(db.settings);
const generated = new Map<ID, GeneratedArtifact[]>();

const investigationSearchKeys: (keyof AiInvestigation)[] = [
  "key",
  "title",
  "summary",
  "projectName",
  "repository",
  "findingKey",
  "findingTitle",
  "assignedTo",
  "tags",
];
const investigationFilterKeys: (keyof AiInvestigation)[] = [
  "status",
  "priority",
  "severity",
  "risk",
  "projectName",
  "assignedTo",
];

/* -------------------------------------------------------------- dashboard */

export const aiDashboardService: AiDashboardService = {
  getOverview: (range = "30d") =>
    request(`/ai-security/overview?range=${range}`, () => {
      const size = range === "7d" ? 7 : range === "90d" ? 30 : 30;
      const slice = <T,>(arr: T[]) => arr.slice(arr.length - size);
      return {
        metrics: buildMetrics(),
        riskDistribution: (["critical", "high", "moderate", "low"] as RiskLevel[]).map((level) => ({
          level,
          count: investigations.filter((i) => i.risk === level).length,
        })),
        confidenceTrend: slice(db.confidenceTrend) as unknown as TimeSeriesPoint[],
        findingCategories: db.findingCategoryCounts,
        investigationTimeline: slice(db.investigationTimelineSeries) as unknown as TimeSeriesPoint[],
        recentActivity: db.activities.slice(0, 8),
      };
    }),
  metrics: () => request("/ai-security/metrics", buildMetrics),
  recentActivity: (limit = 12) =>
    request("/ai-security/activity", () => db.activities.slice(0, limit) as AiActivity[]),
};

function buildMetrics() {
  const open = investigations.filter((i) => i.status !== "resolved" && i.status !== "dismissed");
  const avgConfidence = Math.round(
    investigations.reduce((sum, i) => sum + i.confidence.value, 0) / investigations.length,
  );
  const falsePositives = findings.filter((f) => f.falsePositive).length;
  const approved = recommendations.filter((r) => r.approval === "approved").length;
  return [
    { id: "open", label: "Active investigations", value: open.length, delta: 6.4, trend: "up" as const, intent: "warning" as const, helpText: "Not resolved or dismissed" },
    { id: "critical", label: "Critical risk", value: investigations.filter((i) => i.risk === "critical").length, delta: 2.1, trend: "up" as const, intent: "danger" as const },
    { id: "confidence", label: "Mean model confidence", value: avgConfidence, unit: "percent" as const, delta: 3.8, trend: "up" as const, intent: "success" as const },
    { id: "fp", label: "False positives suppressed", value: falsePositives, delta: 12.5, trend: "up" as const, intent: "success" as const },
    { id: "chains", label: "Attack chains mapped", value: db.attackChains.length, delta: 9.0, trend: "up" as const, intent: "default" as const },
    { id: "recs", label: "Recommendations approved", value: approved, delta: 5.2, trend: "up" as const, intent: "success" as const },
    { id: "plans", label: "Remediation plans", value: plans.length, delta: 1.4, trend: "flat" as const, intent: "default" as const },
    { id: "review", label: "Awaiting human review", value: investigations.filter((i) => i.status === "awaiting-review").length, delta: 4.4, trend: "down" as const, intent: "warning" as const },
  ];
}

/* --------------------------------------------------------- investigations */

export const investigationService: InvestigationService = {
  list: (params = {}) =>
    request("/ai-security/investigations", () =>
      page(applyQuery(investigations, params, investigationSearchKeys, investigationFilterKeys), params),
    ),
  getById: (id) =>
    request(`/ai-security/investigations/${id}`, () =>
      investigations.find((i) => i.id === id) ?? notFound("Investigation", id),
    ),
  detail: (id) =>
    request(`/ai-security/investigations/${id}/detail`, () => {
      const detail = db.investigationDetails[id];
      if (!detail) notFound("Investigation", id);
      const current = investigations.find((i) => i.id === id) ?? detail.investigation;
      return { ...detail, investigation: current };
    }),
  related: (id) =>
    request(`/ai-security/investigations/${id}/related`, () => {
      const detail = db.investigationDetails[id];
      if (!detail) notFound("Investigation", id);
      return detail.relatedInvestigationIds
        .map((rid) => investigations.find((i) => i.id === rid))
        .filter((i): i is AiInvestigation => Boolean(i));
    }),
  updateStatus: (ids, status: InvestigationStatus) =>
    request("/ai-security/investigations/status", () => {
      for (const id of ids) {
        const index = investigations.findIndex((i) => i.id === id);
        if (index >= 0) investigations[index] = { ...investigations[index], status, updatedAt: new Date().toISOString() };
      }
    }),
  assign: (ids, assignee) =>
    request("/ai-security/investigations/assign", () => {
      for (const id of ids) {
        const index = investigations.findIndex((i) => i.id === id);
        if (index >= 0) investigations[index] = { ...investigations[index], assignedTo: assignee };
      }
    }),
  pin: (id, pinned) =>
    request(`/ai-security/investigations/${id}/pin`, () => {
      const index = investigations.findIndex((i) => i.id === id);
      if (index >= 0) investigations[index] = { ...investigations[index], pinned };
    }),
  addNote: (id, body) =>
    request(`/ai-security/investigations/${id}/notes`, () => {
      const detail = db.investigationDetails[id];
      if (!detail) notFound("Investigation", id);
      const note: AiNote = {
        id: `${id}-note-${detail.notes.length + 1}`,
        author: "You",
        role: "security",
        body,
        createdAt: new Date().toISOString(),
      };
      detail.notes = [note, ...detail.notes];
      return note;
    }),
  facets: () =>
    request("/ai-security/investigations/facets", () => ({
      statuses: counted(investigations.map((i) => i.status)),
      risks: counted(investigations.map((i) => i.risk)),
    })),
  savedViews: () => request("/ai-security/views", () => [...views]),
  saveView: (view) =>
    request("/ai-security/views", () => {
      const created: SavedView = { ...view, id: `sv-${views.length + 1}` };
      views.push(created);
      return created;
    }),
  export: (params, format: ExportFormat) =>
    request("/ai-security/investigations/export", () => {
      const rows = applyQuery(investigations, params, investigationSearchKeys, investigationFilterKeys).map((i) => ({
        key: i.key,
        title: i.title,
        status: i.status,
        priority: i.priority,
        severity: i.severity,
        risk: i.risk,
        confidence: i.confidence.value,
        project: i.projectName,
        assignedTo: i.assignedTo ?? "",
        updatedAt: i.updatedAt,
      }));
      return format === "json"
        ? new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })
        : toCsv(rows);
    }),
};

/* ---------------------------------------------------------------- findings */

const findingSearchKeys: (keyof AiFinding)[] = ["key", "title", "category", "projectName", "location", "detectedBy"];
const findingFilterKeys: (keyof AiFinding)[] = ["severity", "status", "category", "projectName", "detectedBy"];

export const aiFindingService: AiFindingService = {
  list: (params = {}) =>
    request("/ai-security/findings", () => page(applyQuery(findings, params, findingSearchKeys, findingFilterKeys), params)),
  markFalsePositive: (ids, value) =>
    request("/ai-security/findings/false-positive", () => {
      for (const id of ids) {
        const index = findings.findIndex((f) => f.id === id);
        if (index >= 0) findings[index] = { ...findings[index], falsePositive: value };
      }
    }),
  promoteToInvestigation: (id) =>
    request(`/ai-security/findings/${id}/promote`, () => {
      const finding = findings.find((f) => f.id === id) ?? notFound("Finding", id);
      const existing = finding.investigationId
        ? investigations.find((i) => i.id === finding.investigationId)
        : undefined;
      return existing ?? investigations[0];
    }),
};

/* -------------------------------------------------------------- root cause */

export const rootCauseService: RootCauseService = {
  get: (investigationId) =>
    request(`/ai-security/root-cause/${investigationId}`, () =>
      db.rootCauses[investigationId] ?? notFound("Root cause analysis", investigationId),
    ),
  regenerate: (investigationId) =>
    request(
      `/ai-security/root-cause/${investigationId}/regenerate`,
      () => {
        const existing = db.rootCauses[investigationId] ?? notFound("Root cause analysis", investigationId);
        const value = Math.min(99, existing.confidence.value + 2);
        const next = {
          ...existing,
          generatedAt: new Date().toISOString(),
          confidence: { ...existing.confidence, value, band: confidenceBand(value) },
        };
        db.rootCauses[investigationId] = next;
        return next;
      },
      { latency: 1400 },
    ),
};

/* ------------------------------------------------------------ threat model */

export const threatModelService: ThreatModelService = {
  list: () => request("/ai-security/threat-models", () => db.threatModels),
  get: (id) =>
    request(`/ai-security/threat-models/${id}`, () =>
      db.threatModels.find((m) => m.id === id) ?? notFound("Threat model", id),
    ),
  heatmap: (id) =>
    request(`/ai-security/threat-models/${id}/heatmap`, () => {
      const model = db.threatModels.find((m) => m.id === id) ?? notFound("Threat model", id);
      const cells = new Map<string, { likelihood: number; impact: number; count: number; investigationIds: ID[] }>();
      for (const threat of model.threats) {
        const key = `${threat.likelihood}:${threat.impact}`;
        const cell = cells.get(key) ?? { likelihood: threat.likelihood, impact: threat.impact, count: 0, investigationIds: [] };
        cell.count += 1;
        cell.investigationIds.push(threat.id);
        cells.set(key, cell);
      }
      return [...cells.values()];
    }),
};

/* ------------------------------------------------------------ attack chains */

const chainSearchKeys: (keyof AttackChain)[] = ["name", "summary"];
const chainFilterKeys: (keyof AttackChain)[] = ["severity", "risk"];

export const attackChainService: AttackChainService = {
  list: (params = {}) =>
    request("/ai-security/attack-chains", () => page(applyQuery(db.attackChains, params, chainSearchKeys, chainFilterKeys), params)),
  get: (id) =>
    request(`/ai-security/attack-chains/${id}`, () =>
      db.attackChains.find((c) => c.id === id) ?? notFound("Attack chain", id),
    ),
  byInvestigation: (investigationId) =>
    request(`/ai-security/attack-chains?investigation=${investigationId}`, () =>
      db.attackChains.filter((c) => c.investigationId === investigationId),
    ),
};

/* --------------------------------------------------------- recommendations */

const recSearchKeys: (keyof AiRecommendation)[] = ["title", "recommendedFix", "alternativeFix"];
const recFilterKeys: (keyof AiRecommendation)[] = ["priority", "approval", "complexity", "breakingChangeRisk"];

export const aiRecommendationService: RecommendationService = {
  list: (params = {}) =>
    request("/ai-security/recommendations", () => page(applyQuery(recommendations, params, recSearchKeys, recFilterKeys), params)),
  get: (id) =>
    request(`/ai-security/recommendations/${id}`, () =>
      recommendations.find((r) => r.id === id) ?? notFound("Recommendation", id),
    ),
  byInvestigation: (investigationId) =>
    request(`/ai-security/recommendations?investigation=${investigationId}`, () =>
      recommendations.filter((r) => r.investigationId === investigationId),
    ),
  setApproval: (id, status: ApprovalStatus) =>
    request(`/ai-security/recommendations/${id}/approval`, () => {
      const index = recommendations.findIndex((r) => r.id === id);
      if (index < 0) notFound("Recommendation", id);
      recommendations[index] = { ...recommendations[index], approval: status, updatedAt: new Date().toISOString() };
      return recommendations[index];
    }),
  toggleVerification: (id, itemId, done) =>
    request(`/ai-security/recommendations/${id}/verification/${itemId}`, () => {
      const index = recommendations.findIndex((r) => r.id === id);
      if (index < 0) notFound("Recommendation", id);
      recommendations[index] = {
        ...recommendations[index],
        verification: recommendations[index].verification.map((v) => (v.id === itemId ? { ...v, done } : v)),
      };
      return recommendations[index];
    }),
};

/* ------------------------------------------------------------- remediation */

const planSearchKeys: (keyof RemediationPlan)[] = ["title", "currentState", "developerNotes", "securityNotes"];
const planFilterKeys: (keyof RemediationPlan)[] = ["approval", "verificationStatus"];

export const aiRemediationService: AiRemediationService = {
  list: (params = {}) =>
    request("/ai-security/remediation", () => page(applyQuery(plans, params, planSearchKeys, planFilterKeys), params)),
  get: (id) => request(`/ai-security/remediation/${id}`, () => plans.find((p) => p.id === id) ?? notFound("Remediation plan", id)),
  setApproval: (id, status: ApprovalStatus) =>
    request(`/ai-security/remediation/${id}/approval`, () => {
      const index = plans.findIndex((p) => p.id === id);
      if (index < 0) notFound("Remediation plan", id);
      plans[index] = { ...plans[index], approval: status, updatedAt: new Date().toISOString() };
      return plans[index];
    }),
  updateNotes: (id, notes) =>
    request(`/ai-security/remediation/${id}/notes`, () => {
      const index = plans.findIndex((p) => p.id === id);
      if (index < 0) notFound("Remediation plan", id);
      plans[index] = { ...plans[index], ...notes, updatedAt: new Date().toISOString() };
      return plans[index];
    }),
  toggleChecklistItem: (id, listId, itemId, done) =>
    request(`/ai-security/remediation/${id}/checklist/${listId}/${itemId}`, () => {
      const index = plans.findIndex((p) => p.id === id);
      if (index < 0) notFound("Remediation plan", id);
      const key = listId === "implementation" ? "implementationChecklist" : "testingChecklist";
      plans[index] = {
        ...plans[index],
        [key]: plans[index][key].map((item) => (item.id === itemId ? { ...item, done } : item)),
      };
      return plans[index];
    }),
};

/* ------------------------------------------------------------- risk matrix */

const likelihoodOf = (inv: AiInvestigation) =>
  1 + (["low", "moderate", "high", "critical"].indexOf(inv.risk) + 1);
const impactOf = (inv: AiInvestigation) =>
  1 + (["low", "medium", "high", "critical"].indexOf(inv.severity) + 1);

export const riskMatrixService: RiskMatrixService = {
  get: (params = {}) =>
    request("/ai-security/risk-matrix", () => {
      const scoped = applyQuery(investigations, params, investigationSearchKeys, investigationFilterKeys);
      const cells = new Map<string, { likelihood: number; impact: number; count: number; investigationIds: ID[] }>();
      for (let l = 1; l <= 5; l += 1) {
        for (let im = 1; im <= 5; im += 1) {
          cells.set(`${l}:${im}`, { likelihood: l, impact: im, count: 0, investigationIds: [] });
        }
      }
      for (const inv of scoped) {
        const key = `${likelihoodOf(inv)}:${impactOf(inv)}`;
        const cell = cells.get(key);
        if (!cell) continue;
        cell.count += 1;
        cell.investigationIds.push(inv.id);
      }
      const matrix: RiskMatrix = {
        cells: [...cells.values()],
        dimensions: {
          business: 72,
          technical: 64,
          operational: 51,
          compliance: 46,
        },
        overallScore: Math.round(
          scoped.reduce((sum, i) => sum + likelihoodOf(i) * impactOf(i), 0) / Math.max(1, scoped.length) * 4,
        ),
        trend: db.riskTrendSeries as unknown as TimeSeriesPoint[],
      };
      return matrix;
    }),
  cellInvestigations: (likelihood, impact) =>
    request(`/ai-security/risk-matrix/${likelihood}/${impact}`, () =>
      investigations.filter((i) => likelihoodOf(i) === likelihood && impactOf(i) === impact),
    ),
};

/* -------------------------------------------------------------- assistants */

const developerTitles: Record<DeveloperArtifactKind, string> = {
  "developer-task": "Developer task",
  "bug-report": "Bug report",
  "technical-explanation": "Technical explanation",
  "implementation-notes": "Implementation notes",
  "testing-checklist": "Testing checklist",
  "regression-checklist": "Regression checklist",
  "commit-message": "Commit message",
  "pull-request-description": "Pull request description",
};

const executiveTitles: Record<ExecutiveArtifactKind, string> = {
  "executive-summary": "Executive summary",
  "management-report": "Management report",
  "risk-summary": "Risk summary",
  "business-impact": "Business impact analysis",
  "priority-roadmap": "Priority roadmap",
  "compliance-summary": "Compliance summary",
  "presentation-report": "Presentation report",
};

function composeArtifact(
  investigationId: ID,
  kind: DeveloperArtifactKind | ExecutiveArtifactKind,
  title: string,
): GeneratedArtifact {
  const inv = investigations.find((i) => i.id === investigationId) ?? notFound("Investigation", investigationId);
  const detail = db.investigationDetails[investigationId];
  const plan = plans.find((p) => p.investigationId === investigationId);
  const rec = recommendations.find((r) => r.investigationId === investigationId);
  const body = [
    `# ${title} — ${inv.key}`,
    "",
    `**Finding:** ${inv.findingKey} · ${inv.findingTitle}`,
    `**Project:** ${inv.projectName} (${inv.repository})`,
    `**Severity:** ${inv.severity} · **Risk:** ${inv.risk} · **Confidence:** ${inv.confidence.value}%`,
    "",
    "## Context",
    detail?.technicalAnalysis ?? inv.summary,
    "",
    "## Business impact",
    detail?.businessAnalysis ?? "Impact assessment pending.",
    "",
    "## Recommended action",
    rec?.recommendedFix ?? "Awaiting recommendation generation.",
    "",
    "## Verification",
    ...(plan?.testingChecklist ?? rec?.verification ?? []).map((v) => `- [${v.done ? "x" : " "}] ${v.label}`),
  ].join("\n");
  const artifact: GeneratedArtifact = {
    id: `art-${investigationId}-${kind}-${(generated.get(investigationId)?.length ?? 0) + 1}`,
    kind,
    title,
    body,
    format: "markdown",
    generatedAt: new Date().toISOString(),
    confidence: inv.confidence,
    investigationId,
  };
  generated.set(investigationId, [artifact, ...(generated.get(investigationId) ?? [])]);
  return artifact;
}

export const developerAssistantService: DeveloperAssistantService = {
  generate: (investigationId, kind) =>
    request(
      `/ai-security/assistants/developer/${investigationId}`,
      () => composeArtifact(investigationId, kind, developerTitles[kind]),
      { latency: 1200 },
    ),
  history: (investigationId) =>
    request(`/ai-security/assistants/developer/${investigationId}/history`, () =>
      (generated.get(investigationId) ?? []).filter((a) => a.kind in developerTitles),
    ),
};

export const executiveAssistantService: ExecutiveAssistantService = {
  generate: (investigationId, kind) =>
    request(
      `/ai-security/assistants/executive/${investigationId}`,
      () => composeArtifact(investigationId, kind, executiveTitles[kind]),
      { latency: 1200 },
    ),
  history: (investigationId) =>
    request(`/ai-security/assistants/executive/${investigationId}/history`, () =>
      (generated.get(investigationId) ?? []).filter((a) => a.kind in executiveTitles),
    ),
};

/* --------------------------------------------------------------- knowledge */

const kbSearchKeys: (keyof KnowledgeArticle)[] = ["code", "title", "summary", "body", "tags"];
const kbFilterKeys: (keyof KnowledgeArticle)[] = ["source"];

export const knowledgeService: KnowledgeService = {
  list: (params = {}) =>
    request("/ai-security/knowledge", () => page(applyQuery(articles, params, kbSearchKeys, kbFilterKeys), params)),
  get: (id) => request(`/ai-security/knowledge/${id}`, () => articles.find((a) => a.id === id) ?? notFound("Article", id)),
  bookmarks: () => request("/ai-security/knowledge/bookmarks", () => articles.filter((a) => a.bookmarked)),
  toggleBookmark: (id, value) =>
    request(`/ai-security/knowledge/${id}/bookmark`, () => {
      const index = articles.findIndex((a) => a.id === id);
      if (index < 0) notFound("Article", id);
      articles[index] = { ...articles[index], bookmarked: value };
      return articles[index];
    }),
  sources: () =>
    request("/ai-security/knowledge/sources", () => {
      const map = new Map<KnowledgeSource, number>();
      for (const a of articles) map.set(a.source, (map.get(a.source) ?? 0) + 1);
      return [...map.entries()].map(([source, count]) => ({ source, count }));
    }),
};

/* ---------------------------------------------------------------- evidence */

const evidenceSearchKeys: (keyof AiEvidence)[] = ["label", "kind", "content", "contentType"];
const evidenceFilterKeys: (keyof AiEvidence)[] = ["kind"];

export const evidenceExplorerService: EvidenceExplorerService = {
  list: (investigationId, params = {}) =>
    request(`/ai-security/evidence?investigation=${investigationId}`, () =>
      page(
        applyQuery(
          db.evidence.filter((e) => e.investigationId === investigationId),
          params,
          evidenceSearchKeys,
          evidenceFilterKeys,
        ),
        { ...params, pageSize: params.pageSize ?? 20 },
      ),
    ),
  get: (id) => request(`/ai-security/evidence/${id}`, () => db.evidence.find((e) => e.id === id) ?? notFound("Evidence", id)),
  timeline: (investigationId) =>
    request(`/ai-security/evidence/${investigationId}/timeline`, () =>
      db.timelineEvents.filter((t) => t.investigationId === investigationId),
    ),
};

export const aiTimelineService: AiTimelineService = {
  list: (investigationId) =>
    request(`/ai-security/timeline/${investigationId}`, () =>
      db.timelineEvents.filter((t) => t.investigationId === investigationId),
    ),
  phases: () =>
    request("/ai-security/timeline/phases", () => [
      { phase: "finding" as const, label: "Finding" },
      { phase: "validation" as const, label: "Validation" },
      { phase: "investigation" as const, label: "Investigation" },
      { phase: "ai-analysis" as const, label: "AI analysis" },
      { phase: "recommendation" as const, label: "Recommendation" },
      { phase: "approval" as const, label: "Approval" },
      { phase: "implementation" as const, label: "Implementation" },
      { phase: "verification" as const, label: "Verification" },
      { phase: "resolved" as const, label: "Resolved" },
    ]),
};

/* ----------------------------------------------------------------- reports */

export const aiReportService: AiReportService = {
  definitions: () => request("/ai-security/reports", () => db.reportDefinitions),
  generate: (id, format: ExportFormat) =>
    request(
      `/ai-security/reports/${id}/generate`,
      () => {
        const def = db.reportDefinitions.find((r) => r.id === id) ?? notFound("Report", id);
        const rows = investigations.slice(0, 40).map((i) => ({
          report: def.name,
          key: i.key,
          title: i.title,
          severity: i.severity,
          risk: i.risk,
          confidence: i.confidence.value,
          status: i.status,
        }));
        return format === "json"
          ? new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })
          : toCsv(rows);
      },
      { latency: 900 },
    ),
};

/* ---------------------------------------------------------------- settings */

export const aiSettingsService: AiSettingsService = {
  get: () => request("/ai-security/settings", () => settings),
  updateThresholds: (next: Partial<AiThresholds>) =>
    request("/ai-security/settings/thresholds", () => {
      Object.assign(settings.thresholds, next);
      return settings.thresholds;
    }),
  toggleProvider: (id, enabled) =>
    request(`/ai-security/settings/providers/${id}`, () => {
      const provider = settings.providers.find((p) => p.id === id) ?? notFound("Provider", id);
      provider.enabled = enabled;
      return provider as AiProviderConfig;
    }),
  toggleNotificationRule: (id, enabled) =>
    request(`/ai-security/settings/notifications/${id}`, () => {
      const rule = settings.notificationRules.find((r) => r.id === id) ?? notFound("Notification rule", id);
      rule.enabled = enabled;
      return rule as AiNotificationRule;
    }),
};

/* ---------------------------------------------------------------- registry */

registerServices({
  aiDashboardService,
  investigationService,
  aiFindingService,
  rootCauseService,
  threatModelService,
  attackChainService,
  aiRecommendationService,
  aiRemediationService,
  riskMatrixService,
  developerAssistantService,
  executiveAssistantService,
  knowledgeService,
  evidenceExplorerService,
  aiTimelineService,
  aiReportService,
  aiSettingsService,
});

export * from "./types";
