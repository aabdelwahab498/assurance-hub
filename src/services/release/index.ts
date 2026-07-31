/**
 * Release Readiness Center — local service adapters.
 *
 * Each adapter satisfies a contract from `./types` and resolves it through the
 * shared `request()` transport. When the ASP.NET Core API lands, replace the
 * resolver bodies with fetch calls — no feature module changes.
 */
import { paginate, request } from "../http";
import { registerServices } from "@/shared/services";
import { applyQuery } from "../security";
import type { ApprovalStatus, ExportFormat, RiskLevel } from "@/shared/enums";
import type { ID, MetricCardModel, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  AccessibilityService,
  ApprovalService,
  AssessmentDraft,
  AssessmentService,
  BusinessValidationService,
  CategorySummary,
  CertificateService,
  CheckCategory,
  CheckStatus,
  ComplianceService,
  CriteriaCheck,
  CriteriaService,
  DeploymentChecklistService,
  DimensionScore,
  PerformanceService,
  PipelineService,
  QualityGateService,
  ReadinessScoreService,
  ReleaseAssessment,
  ReleaseDashboardService,
  ReleaseDimension,
  ReleaseHistoryService,
  ReleaseReportService,
  ReleaseSettingsService,
  RiskHeatmapCell,
  RiskService,
  SeoService,
} from "./types";

/* ------------------------------------------------------------- utilities */

function toBlob(rows: Record<string, unknown>[], format: ExportFormat) {
  if (format === "json") {
    return new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  }
  const headers = Object.keys(rows[0] ?? {});
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(",")),
  ].join("\n");
  return new Blob([csv], { type: "text/csv" });
}

function verdict(overall: number, threshold: number): "ready" | "conditional" | "not-ready" {
  if (overall >= threshold) return "ready";
  if (overall >= threshold - 10) return "conditional";
  return "not-ready";
}

function summarize(category: CheckCategory, checks: CriteriaCheck[]): CategorySummary {
  const groupNames = [...new Set(checks.map((c) => c.group))];
  const scored = checks.filter((c) => c.status !== "not-applicable");
  return {
    category,
    score: scored.length
      ? Math.round(scored.reduce((sum, c) => sum + c.score, 0) / scored.length)
      : 0,
    passed: checks.filter((c) => c.status === "pass").length,
    warned: checks.filter((c) => c.status === "warn").length,
    failed: checks.filter((c) => c.status === "fail").length,
    total: checks.length,
    groups: groupNames.map((group) => {
      const inGroup = checks.filter((c) => c.group === group);
      return {
        group,
        score: Math.round(inGroup.reduce((sum, c) => sum + c.score, 0) / inGroup.length),
        passed: inGroup.filter((c) => c.status === "pass").length,
        total: inGroup.length,
      };
    }),
  };
}

function criteriaAdapter(category: CheckCategory): CriteriaService {
  const source = () => db.allChecks[category];
  return {
    checks: (assessmentId, params = {}) =>
      request(`/release/${assessmentId}/checks/${category}`, () => {
        const filtered = applyQuery(
          source(),
          params,
          ["label", "group", "description", "owner"],
          ["status", "group", "severity"],
        );
        return paginate(filtered, params.page ?? 1, params.pageSize ?? 20);
      }),
    summary: (assessmentId) =>
      request(`/release/${assessmentId}/checks/${category}/summary`, () => summarize(category, source())),
    updateStatus: (_ids, _status) => request(`/release/checks/${category}`, () => undefined),
    export: (_assessmentId, format) =>
      request(`/release/checks/${category}/export`, () =>
        toBlob(source() as unknown as Record<string, unknown>[], format),
      ),
  };
}

/* ------------------------------------------------------------- dashboard */

const dashboardMetrics = (): MetricCardModel[] => {
  const a = db.currentAssessment;
  const dim = (d: ReleaseDimension) => db.dimensionScores.find((s) => s.dimension === d)!;
  return [
    { id: "m-readiness", label: "Overall Readiness", value: db.overallReadiness, unit: "score", delta: 4, intent: db.overallReadiness >= 85 ? "success" : "warning", helpText: "weighted across 9 dimensions" },
    { id: "m-status", label: "Blocking Gates", value: db.qualityGates.filter((g) => g.blocking && g.status === "failed").length, delta: -1, intent: "danger", helpText: "must clear before approval" },
    { id: "m-critical", label: "Critical Issues", value: db.blockingIssues.filter((b) => b.severity === "critical").length, delta: 0, intent: "danger" },
    { id: "m-open", label: "Open Findings", value: a.openFindings, delta: -12, intent: "warning" },
    { id: "m-automation", label: "Automation Score", value: dim("automation").score, unit: "score", delta: dim("automation").delta, intent: "success" },
    { id: "m-security", label: "Security Score", value: dim("security").score, unit: "score", delta: dim("security").delta, intent: "danger" },
    { id: "m-performance", label: "Performance Score", value: dim("performance").score, unit: "score", delta: dim("performance").delta, intent: "warning" },
    { id: "m-accessibility", label: "Accessibility Score", value: dim("accessibility").score, unit: "score", delta: dim("accessibility").delta, intent: "success" },
    { id: "m-seo", label: "SEO Score", value: dim("seo").score, unit: "score", delta: dim("seo").delta, intent: "success" },
    { id: "m-compliance", label: "Compliance Score", value: dim("compliance").score, unit: "score", delta: dim("compliance").delta, intent: "warning" },
    { id: "m-business", label: "Business Validation", value: dim("business-logic").score, unit: "score", delta: dim("business-logic").delta, intent: "warning" },
    { id: "m-ai", label: "AI Confidence", value: a.aiConfidence, unit: "percent", delta: 3, intent: "success" },
  ];
};

export const releaseDashboardService: ReleaseDashboardService = {
  getOverview: (range = "30d") =>
    request("/release/overview", () => {
      const span = range === "7d" ? 7 : range === "90d" ? 30 : 30;
      return {
        metrics: dashboardMetrics(),
        readinessTrend: db.readinessTrend.slice(-span),
        historicalReleases: db.historicalReleases,
        riskDistribution: db.riskDistribution,
        gateTrend: db.gateTrend,
        activeAssessment: db.currentAssessment,
        blockingIssues: db.blockingIssues,
      };
    }),
  metrics: () => request("/release/metrics", dashboardMetrics),
  blockingIssues: () => request("/release/blocking", () => db.blockingIssues),
};

/* ------------------------------------------------------------ assessments */

export const assessmentService: AssessmentService = {
  list: (params = {}) =>
    request("/release/assessments", () => {
      const filtered = applyQuery(
        db.assessments,
        params,
        ["name", "projectName", "branch", "owner", "version"],
        ["status", "applicationType", "environment"],
      );
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 12);
    }),
  getById: (id) =>
    request(`/release/assessments/${id}`, () => {
      const found = db.assessments.find((a) => a.id === id);
      if (!found) throw new Error(`Assessment ${id} not found`);
      return found;
    }),
  current: () => request("/release/assessments/current", () => db.currentAssessment),
  create: (draft: AssessmentDraft) =>
    request("/release/assessments", () => {
      const created: ReleaseAssessment = {
        ...db.currentAssessment,
        id: `asm-${Date.now().toString().slice(-4)}`,
        name: draft.name,
        description: draft.description,
        projectId: draft.projectId,
        projectName: draft.projectId,
        version: draft.version,
        environment: draft.environment,
        applicationType: draft.applicationType,
        repositoryUrl: draft.repositoryUrl,
        branch: draft.branch,
        productionUrl: draft.productionUrl,
        deploymentTarget: draft.deploymentTarget,
        status: "draft",
        readinessScore: 0,
        blockingIssues: 0,
        openFindings: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return created;
    }),
  update: (id) => request(`/release/assessments/${id}`, () => db.assessments.find((a) => a.id === id)!),
  archive: () => request("/release/assessments/archive", () => undefined),
  facets: () =>
    request("/release/assessments/facets", () => {
      const count = <K extends keyof ReleaseAssessment>(key: K) => {
        const map = new Map<string, number>();
        for (const a of db.assessments) {
          const value = String(a[key]);
          map.set(value, (map.get(value) ?? 0) + 1);
        }
        return [...map.entries()].map(([value, c]) => ({ value, count: c }));
      };
      return { statuses: count("status"), types: count("applicationType") };
    }),
  export: (_params, format) =>
    request("/release/assessments/export", () =>
      toBlob(db.assessments as unknown as Record<string, unknown>[], format),
    ),
};

/* ---------------------------------------------------------- readiness score */

const THRESHOLD = 85;

export const readinessScoreService: ReadinessScoreService = {
  get: (assessmentId) =>
    request(`/release/${assessmentId}/readiness`, () => ({
      assessmentId,
      overall: db.overallReadiness,
      threshold: THRESHOLD,
      verdict: verdict(db.overallReadiness, THRESHOLD),
      dimensions: db.dimensionScores,
      computedAt: new Date().toISOString(),
    })),
  breakdown: (assessmentId) => request(`/release/${assessmentId}/readiness/breakdown`, () => db.dimensionScores),
  simulate: (assessmentId, overrides) =>
    request(`/release/${assessmentId}/readiness/simulate`, () => {
      const dimensions: DimensionScore[] = db.dimensionScores.map((d) => {
        const score = overrides[d.dimension] ?? d.score;
        return { ...d, score, passing: score >= d.threshold, contribution: Math.round((score * d.weight) / 100) };
      });
      const overall = Math.round(dimensions.reduce((sum, d) => sum + (d.score * d.weight) / 100, 0));
      return {
        assessmentId,
        overall,
        threshold: THRESHOLD,
        verdict: verdict(overall, THRESHOLD),
        dimensions,
        computedAt: new Date().toISOString(),
      };
    }),
  trend: (assessmentId) =>
    request(`/release/${assessmentId}/readiness/trend`, () =>
      db.readinessTrend.map(({ date, readiness }) => ({ date, readiness })),
    ),
};

/* ----------------------------------------------------------- quality gates */

export const qualityGateService: QualityGateService = {
  list: (assessmentId) => request(`/release/${assessmentId}/gates`, () => db.qualityGates),
  getById: (id) =>
    request(`/release/gates/${id}`, () => {
      const gate = db.qualityGates.find((g) => g.id === id);
      if (!gate) throw new Error(`Gate ${id} not found`);
      return gate;
    }),
  override: (id) => request(`/release/gates/${id}/override`, () => db.qualityGates.find((g) => g.id === id)!),
  revalidate: () => request("/release/gates/revalidate", () => undefined),
  updateThreshold: (id) => request(`/release/gates/${id}`, () => db.qualityGates.find((g) => g.id === id)!),
};

/* --------------------------------------------------------------- pipeline */

export const pipelineService: PipelineService = {
  stages: (assessmentId) => request(`/release/${assessmentId}/pipeline`, () => db.pipelineStages),
  run: (assessmentId) => request(`/release/${assessmentId}/pipeline/run`, () => undefined),
  cancel: (assessmentId) => request(`/release/${assessmentId}/pipeline/cancel`, () => undefined),
  stageLog: (stageId) => request(`/release/pipeline/${stageId}/log`, () => db.stageLogs[stageId] ?? []),
};

/* -------------------------------------------------------------- approvals */

export const approvalService: ApprovalService = {
  list: (assessmentId) => request(`/release/${assessmentId}/approvals`, () => db.approvals),
  decide: (id, decision: ApprovalStatus) =>
    request(`/release/approvals/${id}`, () => ({
      ...db.approvals.find((a) => a.id === id)!,
      status: decision,
      decidedAt: new Date().toISOString(),
    })),
  comments: (assessmentId) => request(`/release/${assessmentId}/comments`, () => db.releaseComments),
  addComment: (assessmentId, body) =>
    request(`/release/${assessmentId}/comments`, () => ({
      id: `cmt-${Date.now()}`,
      assessmentId,
      author: "You",
      role: "Tech Lead",
      body,
      createdAt: new Date().toISOString(),
    })),
  sign: (id, signature) =>
    request(`/release/approvals/${id}/sign`, () => ({
      ...db.approvals.find((a) => a.id === id)!,
      signature,
      status: "approved" as ApprovalStatus,
      decidedAt: new Date().toISOString(),
    })),
};

/* ------------------------------------------------------------- categories */

export const businessValidationService: BusinessValidationService = criteriaAdapter("business-validation");
export const accessibilityService: AccessibilityService = criteriaAdapter("accessibility");
export const seoService: SeoService = criteriaAdapter("seo");

export const performanceService: PerformanceService = {
  ...criteriaAdapter("performance"),
  webVitals: (assessmentId) => request(`/release/${assessmentId}/performance/vitals`, () => db.webVitals),
  budgets: (assessmentId) => request(`/release/${assessmentId}/performance/budgets`, () => db.performanceBudgets),
};

export const releaseComplianceService: ComplianceService = {
  ...criteriaAdapter("compliance"),
  frameworks: (assessmentId) =>
    request(`/release/${assessmentId}/compliance/frameworks`, () => db.complianceFrameworks),
};

/* ------------------------------------------------------------------ risks */

const riskLevelFor = (score: number): RiskLevel =>
  score >= 20 ? "critical" : score >= 12 ? "high" : score >= 6 ? "moderate" : score >= 3 ? "low" : "negligible";

export const riskService: RiskService = {
  list: (assessmentId, params = {}) =>
    request(`/release/${assessmentId}/risks`, () => {
      const filtered = applyQuery(db.risks, params, ["title", "owner", "mitigation"], ["overall", "dimension"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 20);
    }),
  heatmap: (assessmentId) =>
    request(`/release/${assessmentId}/risks/heatmap`, () => {
      const cells: RiskHeatmapCell[] = [];
      for (let likelihood = 5; likelihood >= 1; likelihood -= 1) {
        for (let impact = 1; impact <= 5; impact += 1) {
          const count = db.risks.filter(
            (r) => r.likelihood === likelihood && r.businessImpact === impact,
          ).length;
          cells.push({ likelihood, impact, count, level: riskLevelFor(likelihood * impact) });
        }
      }
      return cells;
    }),
  distribution: (assessmentId) => request(`/release/${assessmentId}/risks/distribution`, () => db.riskDistribution),
  accept: () => request("/release/risks/accept", () => undefined),
};

/* ---------------------------------------------------- deployment checklist */

export const deploymentChecklistService: DeploymentChecklistService = {
  list: (assessmentId) => request(`/release/${assessmentId}/checklist`, () => db.checklistItems),
  toggle: (id, status: CheckStatus) =>
    request(`/release/checklist/${id}`, () => ({
      ...db.checklistItems.find((i) => i.id === id)!,
      status,
      updatedAt: new Date().toISOString(),
    })),
  progress: (assessmentId) =>
    request(`/release/${assessmentId}/checklist/progress`, () => ({
      completed: db.checklistItems.filter((i) => i.status === "pass").length,
      total: db.checklistItems.length,
      blocking: db.checklistItems.filter((i) => i.required && i.status !== "pass").length,
    })),
};

/* ----------------------------------------------------------- certificates */

export const certificateService: CertificateService = {
  list: (params = {}) =>
    request("/release/certificates", () => {
      const filtered = applyQuery(db.certificates, params, ["certificateNumber", "projectName", "version"], []);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 10);
    }),
  getById: (id) =>
    request(`/release/certificates/${id}`, () => {
      const cert = db.certificates.find((c) => c.id === id);
      if (!cert) throw new Error(`Certificate ${id} not found`);
      return cert;
    }),
  forAssessment: (assessmentId) =>
    request(`/release/${assessmentId}/certificate`, () => ({
      ...db.certificates[0],
      assessmentId,
      overallScore: db.overallReadiness,
    })),
  issue: (assessmentId) =>
    request(`/release/${assessmentId}/certificate/issue`, () => ({
      ...db.certificates[0],
      assessmentId,
      releaseDate: new Date().toISOString(),
    })),
  revoke: () => request("/release/certificates/revoke", () => undefined),
  download: (id, format) =>
    request(`/release/certificates/${id}/download`, () =>
      toBlob([db.certificates.find((c) => c.id === id) as unknown as Record<string, unknown>], format),
    ),
};

/* ---------------------------------------------------------------- history */

export const releaseHistoryService: ReleaseHistoryService = {
  list: (params = {}) =>
    request("/release/history", () => {
      const filtered = applyQuery(db.history, params, ["projectName", "version", "notes"], ["kind", "status"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 12);
    }),
  timeline: (limit = 12) => request("/release/history/timeline", () => db.history.slice(0, limit)),
  compare: (baseId, targetId) =>
    request("/release/history/compare", () => {
      const base = db.history.find((h) => h.id === baseId) ?? db.history[1];
      const target = db.history.find((h) => h.id === targetId) ?? db.history[0];
      return {
        base,
        target,
        dimensions: db.dimensionScores.map((d, i) => {
          const baseScore = Math.max(40, d.score - ((i * 7) % 15));
          return { dimension: d.dimension, base: baseScore, target: d.score, delta: d.score - baseScore };
        }),
      };
    }),
};

/* ---------------------------------------------------------------- reports */

export const releaseReportService: ReleaseReportService = {
  definitions: () => request("/release/reports", () => db.reportDefinitions),
  generate: (definitionId, assessmentId, format) =>
    request(`/release/reports/${definitionId}/generate`, () =>
      toBlob([{ definitionId, assessmentId, generatedAt: new Date().toISOString() }], format),
    ),
  schedule: () => request("/release/reports/schedule", () => undefined),
};

/* --------------------------------------------------------------- settings */

export const releaseSettingsService: ReleaseSettingsService = {
  policies: (category) =>
    request("/release/policies", () =>
      category ? db.policies.filter((p) => p.category === category) : db.policies,
    ),
  updatePolicy: (id, patch) =>
    request(`/release/policies/${id}`, () => ({ ...db.policies.find((p) => p.id === id)!, ...patch })),
};

/* -------------------------------------------------------- evidence access */

export const releaseEvidenceService = {
  list: (assessmentId: ID, params: QueryParams = {}) =>
    request(`/release/${assessmentId}/evidence`, () => {
      const filtered = applyQuery(db.evidence, params, ["title", "capturedBy", "reference"], ["kind", "dimension"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 12);
    }),
};

registerServices({
  releaseDashboardService,
  assessmentService,
  readinessScoreService,
  qualityGateService,
  pipelineService,
  approvalService,
  businessValidationService,
  accessibilityService,
  performanceService,
  seoService,
  releaseComplianceService,
  riskService,
  deploymentChecklistService,
  certificateService,
  releaseHistoryService,
  releaseReportService,
  releaseSettingsService,
});
