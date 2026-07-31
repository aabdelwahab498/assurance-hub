/**
 * SEO & Digital Experience Intelligence — local service adapters.
 *
 * Each adapter satisfies a contract from `./types` and resolves through the
 * shared `request()` transport. Swap resolver bodies for fetch calls when the
 * ASP.NET Core API lands — no feature module changes required.
 */
import { paginate, request } from "../http";
import { applyQuery } from "../security";
import type { ExportFormat, ID, IssueStatus } from "@/shared/enums";
import type { MetricCardModel, Paginated, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  AccessibilityService,
  AdvisorRequest,
  AdvisorSuggestion,
  AiSeoAdvisorService,
  AnalyzedPage,
  AuditComparison,
  AuditDraft,
  CompetitorService,
  ContentIntelligenceService,
  OptimizationTask,
  OptimizationTaskService,
  PerformanceService,
  ReportRequest,
  SchemaCoverage,
  SchemaService,
  SchemaTypeName,
  SearchVisibilityService,
  SeoAudit,
  SeoAuditService,
  SeoDashboardService,
  SeoIssue,
  SeoIssueService,
  SeoReportService,
  SeoScoreSet,
  SeoSettings,
  SeoSettingsService,
  TaskBoardColumn,
  TaskStatus,
  TechnicalSeoService,
  TrendSeries,
} from "./types";

/* ------------------------------------------------------------- utilities */

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const nowIso = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

function toBlob(rows: Record<string, unknown>[], format: ExportFormat) {
  if (format === "json" || format === "pdf") {
    return new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  }
  const headers = Object.keys(rows[0] ?? {});
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
  return new Blob([csv], { type: "text/csv" });
}

/* mutable in-memory stores (replaced by API state later) */
const auditStore: SeoAudit[] = clone(db.audits);
const issueStore: SeoIssue[] = clone(db.issues);
const taskStore: OptimizationTask[] = clone(db.tasks);
const advisorStore: AdvisorSuggestion[] = clone(db.advisorSuggestions);
const schemaStore = clone(db.schemaEntities);
const competitorStore = clone(db.competitors);
const reportStore = clone(db.reports);
let settingsStore: SeoSettings = clone(db.settings);

function requireAudit(id: ID) {
  const audit = auditStore.find((a) => a.id === id);
  if (!audit) throw new Error(`Audit ${id} not found`);
  return audit;
}

/* ------------------------------------------------------------- dashboard */

function metrics(scores: SeoScoreSet): MetricCardModel[] {
  const open = issueStore.filter((i) => i.status === "open" || i.status === "triaged");
  const bySeverity = (s: string) => open.filter((i) => i.severity === s).length;
  return [
    { id: "seo-overall", label: "Overall SEO score", value: scores.overall, unit: "score", delta: 4, trend: "up", intent: scores.overall >= 75 ? "success" : "warning", helpText: "Weighted composite across every category" },
    { id: "seo-technical", label: "Technical score", value: scores.technical, unit: "score", delta: 2, trend: "up", intent: "success" },
    { id: "seo-content", label: "Content score", value: scores.content, unit: "score", delta: -1, trend: "down", intent: "warning" },
    { id: "seo-performance", label: "Performance score", value: scores.performance, unit: "score", delta: 6, trend: "up", intent: scores.performance >= 70 ? "success" : "warning" },
    { id: "seo-a11y", label: "Accessibility score", value: scores.accessibility, unit: "score", delta: 3, trend: "up", intent: "success" },
    { id: "seo-schema", label: "Schema coverage", value: scores.schema, unit: "percent", delta: 5, trend: "up", intent: "warning" },
    { id: "seo-index", label: "Index health", value: Math.round((db.indexability.filter((r) => r.indexable).length / db.indexability.length) * 100), unit: "percent", delta: 1, trend: "flat", intent: "success" },
    { id: "seo-crawl", label: "Crawl health", value: Math.round(100 - (db.crawlStats.at(-1)!.errors / db.crawlStats.at(-1)!.crawled) * 100), unit: "percent", delta: -2, trend: "down", intent: "warning" },
    { id: "seo-broken", label: "Broken links", value: db.brokenLinks.length, unit: "count", delta: -4, trend: "down", intent: "danger" },
    { id: "seo-warnings", label: "Warnings", value: bySeverity("medium") + bySeverity("low"), unit: "count", delta: -12, trend: "down", intent: "warning" },
    { id: "seo-errors", label: "Errors", value: bySeverity("critical") + bySeverity("high"), unit: "count", delta: -3, trend: "down", intent: "danger" },
    { id: "seo-ai", label: "AI optimization score", value: scores.aiReadiness, unit: "score", delta: 7, trend: "up", intent: "success" },
  ];
}

export const seoDashboardService: SeoDashboardService = {
  getOverview: (range) =>
    request("/seo/overview", () => {
      const span = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      return {
        metrics: metrics(db.currentScores),
        seoTrend: db.seoTrend.slice(-span),
        performanceTrend: db.performanceTrend.slice(-span),
        issueDistribution: db.seoCategoriesDistribution(issueStore),
        topOpportunities: db.opportunities,
        latestAudit: auditStore[0],
        scores: db.currentScores,
      };
    }),
  getScoreSet: (auditId) =>
    request("/seo/scores", () => (auditId ? requireAudit(auditId).scores : db.currentScores)),
  getTrends: (metricsWanted, range) =>
    request("/seo/trends", () => {
      const span = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      return metricsWanted.map<TrendSeries>((metric) => ({
        metric,
        points: db.seoTrend.slice(-span).map((p) => ({
          date: p.date,
          [metric]: typeof p[metric] === "number" ? (p[metric] as number) : (p.overall as number),
        })),
      }));
    }),
};

/* ---------------------------------------------------------------- audits */

export const seoAuditService: SeoAuditService = {
  list: (params) =>
    request("/seo/audits", () => {
      const filtered = applyQuery(auditStore, params, ["name", "targetUrl", "environment"], ["status", "environment", "scope"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 10);
    }),
  getById: (id) => request(`/seo/audits/${id}`, () => requireAudit(id)),
  create: (draft: AuditDraft) =>
    request("/seo/audits", () => {
      const audit: SeoAudit = {
        id: uid("audit"),
        name: draft.name,
        targetUrl: draft.targetUrl,
        environment: draft.environment,
        scope: draft.scope,
        status: "draft",
        progress: 0,
        pagesCrawled: 0,
        pagesTotal: draft.maxPages,
        createdAt: nowIso(),
        createdBy: "You",
        saved: false,
        scores: { overall: 0, technical: 0, content: 0, performance: 0, accessibility: 0, schema: 0, aiReadiness: 0 },
        issueCounts: { critical: 0, high: 0, medium: 0, low: 0, info: 0 },
        tags: draft.tags ?? [],
      };
      auditStore.unshift(audit);
      return audit;
    }),
  run: (id) =>
    request(`/seo/audits/${id}/run`, () => {
      const audit = requireAudit(id);
      audit.status = "running";
      audit.startedAt = nowIso();
      audit.progress = Math.max(audit.progress, 5);
      return audit;
    }),
  pause: (id) =>
    request(`/seo/audits/${id}/pause`, () => {
      const audit = requireAudit(id);
      audit.status = "paused";
      return audit;
    }),
  resume: (id) =>
    request(`/seo/audits/${id}/resume`, () => {
      const audit = requireAudit(id);
      audit.status = "running";
      return audit;
    }),
  cancel: (id) =>
    request(`/seo/audits/${id}/cancel`, () => {
      const audit = requireAudit(id);
      audit.status = "cancelled";
      audit.finishedAt = nowIso();
      return audit;
    }),
  save: (id, saved) =>
    request(`/seo/audits/${id}/save`, () => {
      const audit = requireAudit(id);
      audit.saved = saved;
      return audit;
    }),
  remove: (id) =>
    request(`/seo/audits/${id}`, () => {
      const index = auditStore.findIndex((a) => a.id === id);
      if (index >= 0) auditStore.splice(index, 1);
    }),
  logs: (id) => request(`/seo/audits/${id}/logs`, () => db.auditLogs[id] ?? db.auditLogs[db.audits[0].id]),
  compare: (baselineId, candidateId) =>
    request("/seo/audits/compare", (): AuditComparison => {
      const baseline = requireAudit(baselineId);
      const candidate = requireAudit(candidateId);
      const keys = Object.keys(baseline.scores) as (keyof SeoScoreSet)[];
      const scoreDeltas = keys.reduce(
        (acc, key) => ({ ...acc, [key]: candidate.scores[key] - baseline.scores[key] }),
        {} as Record<keyof SeoScoreSet, number>,
      );
      return {
        baseline,
        candidate,
        scoreDeltas,
        resolvedIssues: issueStore.filter((i) => i.status === "resolved").slice(0, 8),
        newIssues: issueStore.filter((i) => i.status === "open").slice(0, 10),
        unchangedCount: issueStore.length - 18,
      };
    }),
  pages: (id, params) =>
    request(`/seo/audits/${id}/pages`, () => {
      const filtered = applyQuery(db.pages as AnalyzedPage[], params, ["url", "title", "path"], []);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 20);
    }),
};

/* --------------------------------------------------------- technical seo */

export const technicalSeoService: TechnicalSeoService = {
  checks: () => request("/seo/technical/checks", () => db.technicalChecks),
  group: (_auditId, group, params) =>
    request(`/seo/technical/${group}`, () => {
      const codes = db.technicalGroupCodes[group] ?? [];
      const filtered = applyQuery(
        issueStore.filter((i) => codes.includes(i.code)),
        params,
        ["title", "url", "code"],
        ["severity", "status"],
      );
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  redirectChains: () => request("/seo/technical/redirects", () => db.redirectChains),
  duplicates: () => request("/seo/technical/duplicates", () => db.duplicateGroups),
};

/* -------------------------------------------------- content intelligence */

export const contentIntelligenceService: ContentIntelligenceService = {
  list: (_auditId, params) =>
    request("/seo/content", () => {
      const filtered = applyQuery(db.contentAnalyses, params, ["url", "title"], []);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 12);
    }),
  getByPage: (pageId) =>
    request(`/seo/content/${pageId}`, () => {
      const found = db.contentAnalyses.find((c) => c.pageId === pageId);
      if (!found) throw new Error(`Content analysis for ${pageId} not found`);
      return found;
    }),
  keywordIntents: () => request("/seo/content/keywords", () => db.keywordIntents),
  duplicates: () => request("/seo/content/duplicates", () => db.duplicateGroups),
};

/* -------------------------------------------------------- ai seo advisor */

export const aiSeoAdvisorService: AiSeoAdvisorService = {
  list: (params) =>
    request("/seo/advisor", () => {
      const filtered = applyQuery(advisorStore, params, ["title", "url", "proposed"], ["kind", "status", "difficulty", "impact"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 12);
    }),
  generate: (req: AdvisorRequest) =>
    request("/seo/advisor/generate", () => {
      const page = db.pages.find((p) => p.id === req.pageId) ?? db.pages[0];
      const created = req.kinds.map<AdvisorSuggestion>((kind) => ({
        id: uid("advice"),
        kind,
        pageId: page.id,
        url: page.url,
        title: `AI proposal — ${kind.replace("-", " ")}`,
        rationale: `Generated from crawl evidence for ${page.path}${req.keywords?.length ? ` targeting ${req.keywords.join(", ")}` : ""}.`,
        difficulty: "easy",
        impact: "medium",
        aiGenerated: true,
        current: kind === "title" ? page.title : kind === "meta-description" ? page.metaDescription || "(none)" : "Current structure",
        proposed:
          kind === "title"
            ? `${page.title.split("|")[0].trim()} | Contoso Digital`
            : kind === "meta-description"
              ? "Enterprise-grade commerce infrastructure with ledger-accurate payments, built for regulated teams."
              : "Proposed improvement generated from crawl evidence.",
        estimatedSeoGain: 6,
        estimatedMinutes: 25,
        confidence: 82,
        status: "suggested",
        createdAt: nowIso(),
      }));
      advisorStore.unshift(...created);
      return created;
    }),
  accept: (id) =>
    request(`/seo/advisor/${id}/accept`, () => {
      const item = advisorStore.find((a) => a.id === id);
      if (!item) throw new Error("Suggestion not found");
      item.status = "accepted";
      return item;
    }),
  reject: (id) =>
    request(`/seo/advisor/${id}/reject`, () => {
      const item = advisorStore.find((a) => a.id === id);
      if (!item) throw new Error("Suggestion not found");
      item.status = "rejected";
      return item;
    }),
  explain: (subjectId) =>
    request(`/seo/advisor/${subjectId}/explain`, () => {
      const issue = issueStore.find((i) => i.id === subjectId);
      return {
        subjectId,
        summary:
          issue?.description ??
          "This recommendation improves how search engines and AI systems parse, attribute and rank the page.",
        reasoning: [
          "Crawl evidence shows the signal is missing or malformed on the affected URLs.",
          "Competing results in the same SERP cluster all satisfy this signal.",
          `Estimated composite score gain: +${issue ? Math.round(issue.seoImpact / 10) : 5} points once resolved and rechecked.`,
        ],
        references: [
          { label: "Google Search Central", url: "https://developers.google.com/search/docs" },
          { label: "Schema.org reference", url: "https://schema.org/docs/full.html" },
        ],
        generatedAt: nowIso(),
      };
    }),
};

/* --------------------------------------------------------- schema center */

export const schemaService: SchemaService = {
  entities: (params) =>
    request("/seo/schema", () => {
      const filtered = applyQuery(schemaStore, params, ["url", "type"], ["type"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 12);
    }),
  coverage: () =>
    request("/seo/schema/coverage", (): SchemaCoverage[] =>
      db.schemaTypeList.map((type) => {
        const detected = schemaStore.filter((s) => s.type === type);
        const expected = db.schemaExpected[type] ?? 1;
        const valid = detected.filter((s) => s.valid).length;
        const coverage = Math.min(100, Math.round((detected.length / expected) * 100));
        return {
          type,
          detected: detected.length,
          expected,
          valid,
          coverage,
          status: coverage >= 90 ? "complete" : coverage > 0 ? "partial" : "missing",
        };
      }),
    ),
  getById: (id) =>
    request(`/seo/schema/${id}`, () => {
      const found = schemaStore.find((s) => s.id === id);
      if (!found) throw new Error("Schema entity not found");
      return found;
    }),
  validate: (json, type) =>
    request("/seo/schema/validate", () => {
      const errors: string[] = [];
      const warnings: string[] = [];
      if (!json["@context"]) errors.push("Missing @context");
      if (!json["@type"]) errors.push("Missing @type");
      if (!json.name && type !== "BreadcrumbList") warnings.push("Recommended property 'name' is missing");
      return { valid: errors.length === 0, errors, warnings };
    }),
  generate: (type: SchemaTypeName, pageId) =>
    request("/seo/schema/generate", () => {
      const page = db.pages.find((p) => p.id === pageId) ?? db.pages[0];
      const entity = {
        id: uid("schema"),
        type,
        url: page.url,
        pageId: page.id,
        valid: true,
        warnings: [],
        errors: [],
        requiredCoverage: 100,
        recommendedCoverage: 70,
        json: { "@context": "https://schema.org", "@type": type, name: page.title, url: page.url },
        detectedAt: nowIso(),
      };
      schemaStore.unshift(entity);
      return entity;
    }),
};

/* ----------------------------------------------------------- performance */

export const performanceService: PerformanceService = {
  vitals: () => request("/seo/performance/vitals", () => db.vitals),
  resources: () => request("/seo/performance/resources", () => db.resources),
  renderBlocking: () => request("/seo/performance/render-blocking", () => db.resources.filter((r) => r.renderBlocking)),
  media: (params) =>
    request("/seo/performance/media", () => {
      const filtered = applyQuery(db.mediaAssets, params, ["url", "pageUrl", "format"], ["kind", "format"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  timeline: () => request("/seo/performance/timeline", () => db.performanceTrend),
};

/* --------------------------------------------------------- accessibility */

export const accessibilityService: AccessibilityService = {
  violations: (params) =>
    request("/seo/accessibility/violations", () => {
      const filtered = applyQuery(db.a11yViolations, params, ["title", "rule", "url", "selector"], ["group", "severity", "level", "status"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  matrix: () => request("/seo/accessibility/matrix", () => db.a11yMatrix),
  summary: () =>
    request("/seo/accessibility/summary", (): MetricCardModel[] => {
      const total = db.a11yViolations.length;
      const critical = db.a11yViolations.filter((v) => v.severity === "critical").length;
      const pass = db.a11yMatrix.filter((c) => c.status === "pass").length;
      return [
        { id: "a11y-score", label: "Accessibility score", value: db.currentScores.accessibility, unit: "score", trend: "up", delta: 3, intent: "success" },
        { id: "a11y-violations", label: "Open violations", value: total, unit: "count", trend: "down", delta: -9, intent: "warning" },
        { id: "a11y-critical", label: "Critical violations", value: critical, unit: "count", trend: "down", delta: -2, intent: "danger" },
        { id: "a11y-criteria", label: "WCAG criteria passing", value: pass, unit: "count", trend: "up", delta: 1, intent: "success" },
      ];
    }),
};

/* ------------------------------------------------------ search visibility */

export const searchVisibilityService: SearchVisibilityService = {
  indexability: (params) =>
    request("/seo/visibility/indexability", () => {
      const filtered = applyQuery(db.indexability, params, ["url", "reason", "robots"], ["indexable", "statusCode"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  crawlStats: (range) =>
    request("/seo/visibility/crawl", () => db.crawlStats.slice(range === "7d" ? -7 : range === "30d" ? -30 : -90)),
  brokenLinks: (params) =>
    request("/seo/visibility/broken-links", () => {
      const filtered = applyQuery(db.brokenLinks, params, ["sourceUrl", "targetUrl", "anchor"], ["statusCode", "internal"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  internalLinks: (params) =>
    request("/seo/visibility/internal-links", () => {
      const filtered = applyQuery(db.internalLinks, params, ["url", "cluster"], ["cluster", "orphan"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  health: () => request("/seo/visibility/health", () => db.visibilityHealth),
  aiReadiness: () => request("/seo/visibility/ai-readiness", () => db.aiReadiness),
};

/* ---------------------------------------------------------------- issues */

export const seoIssueService: SeoIssueService = {
  list: (params) =>
    request("/seo/issues", () => {
      const filtered = applyQuery(issueStore, params, ["title", "url", "code", "description"], ["category", "severity", "status", "difficulty", "auditId"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  getById: (id) =>
    request(`/seo/issues/${id}`, () => {
      const found = issueStore.find((i) => i.id === id);
      if (!found) throw new Error("Issue not found");
      return found;
    }),
  setStatus: (id, status) =>
    request(`/seo/issues/${id}/status`, () => {
      const found = issueStore.find((i) => i.id === id);
      if (!found) throw new Error("Issue not found");
      found.status = status;
      found.lastCheckedAt = nowIso();
      return found;
    }),
  assign: (id, assigneeId) =>
    request(`/seo/issues/${id}/assign`, () => {
      const found = issueStore.find((i) => i.id === id);
      if (!found) throw new Error("Issue not found");
      found.assigneeId = assigneeId;
      return found;
    }),
  recheck: (id) =>
    request(`/seo/issues/${id}/recheck`, () => {
      const found = issueStore.find((i) => i.id === id);
      if (!found) throw new Error("Issue not found");
      found.lastCheckedAt = nowIso();
      const stillPresent = found.status !== "resolved";
      return {
        issueId: id,
        status: found.status,
        checkedAt: found.lastCheckedAt,
        scoreDelta: stillPresent ? 0 : Math.round(found.seoImpact / 12),
        message: stillPresent
          ? "Signal still present on the live URL — the finding remains open."
          : "Signal no longer detected. The finding is verified as resolved.",
      };
    }),
  compare: (id) =>
    request(`/seo/issues/${id}/compare`, () => {
      const found = issueStore.find((i) => i.id === id);
      if (!found) throw new Error("Issue not found");
      return {
        issueId: id,
        before: { value: found.before ?? found.evidence ?? "Signal missing", score: 42, capturedAt: found.firstSeenAt },
        after: { value: found.after ?? found.recommendation, score: 42 + Math.round(found.seoImpact / 4), capturedAt: found.lastCheckedAt },
        improvements: [found.recommendation, "Recheck confirms the corrected markup is served to crawlers."],
      };
    }),
  history: (id) =>
    request(`/seo/issues/${id}/history`, () =>
      db.issueEvents[id] ?? [
        { id: `${id}-e1`, issueId: id, at: nowIso(), actor: "SEO crawler", action: "detected" as const, note: "Detected during the latest crawl" },
      ],
    ),
  bulkStatus: (ids, status: IssueStatus) =>
    request("/seo/issues/bulk-status", () => {
      const updated: SeoIssue[] = [];
      for (const id of ids) {
        const found = issueStore.find((i) => i.id === id);
        if (found) {
          found.status = status;
          updated.push(found);
        }
      }
      return updated;
    }),
};

/* ----------------------------------------------------------------- tasks */

const boardOrder: { status: TaskStatus; label: string }[] = [
  { status: "backlog", label: "Backlog" },
  { status: "todo", label: "To do" },
  { status: "in-progress", label: "In progress" },
  { status: "in-review", label: "In review" },
  { status: "done", label: "Done" },
  { status: "blocked", label: "Blocked" },
];

export const optimizationTaskService: OptimizationTaskService = {
  list: (params) =>
    request("/seo/tasks", () => {
      const filtered = applyQuery(taskStore, params, ["title", "description", "suggestedOwner"], ["status", "priority", "category", "difficulty", "businessImpact"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 15);
    }),
  board: () =>
    request("/seo/tasks/board", (): TaskBoardColumn[] =>
      boardOrder.map(({ status, label }) => ({ status, label, tasks: taskStore.filter((t) => t.status === status) })),
    ),
  getById: (id) =>
    request(`/seo/tasks/${id}`, () => {
      const found = taskStore.find((t) => t.id === id);
      if (!found) throw new Error("Task not found");
      return found;
    }),
  createFromIssue: (issueId, overrides) =>
    request("/seo/tasks", () => {
      const issue = issueStore.find((i) => i.id === issueId);
      if (!issue) throw new Error("Issue not found");
      const task: OptimizationTask = {
        id: uid("seo-task"),
        title: issue.title,
        description: `${issue.description} ${issue.recommendation}`,
        category: issue.category,
        issueIds: [issue.id],
        priority: issue.severity === "critical" ? "critical" : issue.severity === "high" ? "high" : issue.severity === "low" ? "low" : "medium",
        status: "todo",
        progress: 0,
        seoImpact: issue.seoImpact,
        businessImpact: issue.severity === "critical" ? "critical" : "medium",
        estimatedHours: issue.effortHours,
        difficulty: issue.difficulty,
        suggestedOwner: "Web Platform",
        createdAt: nowIso(),
        updatedAt: nowIso(),
        labels: [issue.category],
        history: [{ id: uid("ev"), at: nowIso(), actor: "You", action: "created", note: `Generated from ${issue.code}` }],
        ...overrides,
      };
      taskStore.unshift(task);
      issue.taskId = task.id;
      return task;
    }),
  update: (id, patch) =>
    request(`/seo/tasks/${id}`, () => {
      const found = taskStore.find((t) => t.id === id);
      if (!found) throw new Error("Task not found");
      Object.assign(found, patch, { updatedAt: nowIso() });
      return found;
    }),
  setStatus: (id, status, note) =>
    request(`/seo/tasks/${id}/status`, () => {
      const found = taskStore.find((t) => t.id === id);
      if (!found) throw new Error("Task not found");
      const from = found.status;
      found.status = status;
      found.progress = status === "done" ? 100 : status === "in-review" ? 80 : status === "in-progress" ? Math.max(found.progress, 25) : found.progress;
      found.updatedAt = nowIso();
      found.history = [...found.history, { id: uid("ev"), at: nowIso(), actor: "You", action: "status", from, to: status, note }];
      return found;
    }),
  assign: (id, ownerId, ownerName) =>
    request(`/seo/tasks/${id}/assign`, () => {
      const found = taskStore.find((t) => t.id === id);
      if (!found) throw new Error("Task not found");
      found.ownerId = ownerId;
      found.ownerName = ownerName;
      found.updatedAt = nowIso();
      found.history = [...found.history, { id: uid("ev"), at: nowIso(), actor: "You", action: "assigned", to: ownerName }];
      return found;
    }),
  remove: (id) =>
    request(`/seo/tasks/${id}`, () => {
      const index = taskStore.findIndex((t) => t.id === id);
      if (index >= 0) taskStore.splice(index, 1);
    }),
};

/* ------------------------------------------------------------ competitor */

export const competitorService: CompetitorService = {
  list: (params) =>
    request("/seo/competitors", () => {
      const filtered = applyQuery(competitorStore, params, ["name", "domain"], ["tracked"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 10);
    }),
  add: (input) =>
    request("/seo/competitors", () => {
      const competitor = {
        id: uid("comp"),
        name: input.name,
        domain: input.domain,
        tracked: true,
        scores: { overall: 0, technical: 0, content: 0, performance: 0, accessibility: 0, schema: 0, aiReadiness: 0 },
        keywordCoverage: 0,
        contentDepth: 0,
        schemaTypes: [],
        dataSource: "manual" as const,
      };
      competitorStore.unshift(competitor);
      return competitor;
    }),
  remove: (id) =>
    request(`/seo/competitors/${id}`, () => {
      const index = competitorStore.findIndex((c) => c.id === id);
      if (index >= 0) competitorStore.splice(index, 1);
    }),
  track: (id, tracked) =>
    request(`/seo/competitors/${id}/track`, () => {
      const found = competitorStore.find((c) => c.id === id);
      if (!found) throw new Error("Competitor not found");
      found.tracked = tracked;
      return found;
    }),
  compare: (ids) =>
    request("/seo/competitors/compare", () => {
      const them = competitorStore.filter((c) => ids.includes(c.id));
      return {
        us: {
          domain: db.DOMAIN.replace("https://", ""),
          scores: db.currentScores,
          keywordCoverage: 68,
          schemaTypes: db.schemaTypeList.filter((t) => schemaStore.some((s) => s.type === t)),
        },
        them,
        gaps: them.flatMap((c) => [
          { label: `${c.name} — performance`, category: "performance" as const, delta: c.scores.performance - db.currentScores.performance, recommendation: "Close the LCP gap by preloading hero media and trimming third-party tags." },
          { label: `${c.name} — schema coverage`, category: "schema" as const, delta: c.scores.schema - db.currentScores.schema, recommendation: "Publish the structured data types the competitor emits but you do not." },
        ]),
        requiresBackend: true,
        integrationNote:
          "Competitor metrics are captured manually until a search-data provider is connected through the platform integration registry. The comparison workspace, contracts and workflows are already wired for that provider.",
      };
    }),
};

/* --------------------------------------------------------------- reports */

export const seoReportService: SeoReportService = {
  list: (params) =>
    request("/seo/reports", () => {
      const filtered = applyQuery(reportStore, params, ["name", "generatedBy"], ["kind", "format", "status"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 10);
    }),
  generate: (req: ReportRequest) =>
    request("/seo/reports", () => {
      const report = {
        id: uid("seo-report"),
        name: `${req.kind[0].toUpperCase()}${req.kind.slice(1)} report — ${requireAudit(req.auditId).name}`,
        kind: req.kind,
        auditId: req.auditId,
        generatedAt: nowIso(),
        generatedBy: "You",
        format: req.format,
        sizeBytes: 240_000,
        status: "ready" as const,
        sections: req.sections ?? ["Scores", "Findings", "Recommendations", "Trends"],
      };
      reportStore.unshift(report);
      return report;
    }),
  download: (id) =>
    request(`/seo/reports/${id}/download`, () => {
      const report = reportStore.find((r) => r.id === id);
      const rows = issueStore.slice(0, 60).map((i) => ({
        code: i.code,
        title: i.title,
        category: i.category,
        severity: i.severity,
        status: i.status,
        url: i.url,
        recommendation: i.recommendation,
      }));
      return toBlob(rows, report?.format ?? "csv");
    }),
  remove: (id) =>
    request(`/seo/reports/${id}`, () => {
      const index = reportStore.findIndex((r) => r.id === id);
      if (index >= 0) reportStore.splice(index, 1);
    }),
};

/* -------------------------------------------------------------- settings */

export const seoSettingsService: SeoSettingsService = {
  get: () => request("/seo/settings", () => settingsStore),
  update: (patch) =>
    request("/seo/settings", () => {
      settingsStore = { ...settingsStore, ...patch };
      return settingsStore;
    }),
};

export type SeoPaginated<T> = Paginated<T>;
