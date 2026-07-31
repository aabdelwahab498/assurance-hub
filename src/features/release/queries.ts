/**
 * TanStack Query options for the Release Readiness Center.
 * Every option resolves a typed service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import type { CriteriaService, ReleaseDimension } from "@/services/release/types";
import {
  accessibilityService,
  approvalService,
  assessmentService,
  businessValidationService,
  certificateService,
  deploymentChecklistService,
  performanceService,
  pipelineService,
  qualityGateService,
  readinessScoreService,
  releaseComplianceService,
  releaseDashboardService,
  releaseEvidenceService,
  releaseHistoryService,
  releaseReportService,
  releaseSettingsService,
  riskService,
  seoService,
} from "@/services/release";

const key = (...parts: unknown[]) => ["release", ...parts];

export const releaseOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => releaseDashboardService.getOverview(range) });

export const assessmentsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("assessments", params), queryFn: () => assessmentService.list(params) });

export const assessmentFacetsQuery = () =>
  queryOptions({ queryKey: key("assessment-facets"), queryFn: () => assessmentService.facets() });

export const currentAssessmentQuery = () =>
  queryOptions({ queryKey: key("assessment", "current"), queryFn: () => assessmentService.current() });

export const assessmentQuery = (id: ID) =>
  queryOptions({ queryKey: key("assessment", id), queryFn: () => assessmentService.getById(id) });

export const readinessScoreQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("score", assessmentId), queryFn: () => readinessScoreService.get(assessmentId) });

export const readinessTrendQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("score-trend", assessmentId), queryFn: () => readinessScoreService.trend(assessmentId) });

export const simulatedScoreQuery = (assessmentId: ID, overrides: Partial<Record<ReleaseDimension, number>>) =>
  queryOptions({
    queryKey: key("score-simulate", assessmentId, overrides),
    queryFn: () => readinessScoreService.simulate(assessmentId, overrides),
  });

export const qualityGatesQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("gates", assessmentId), queryFn: () => qualityGateService.list(assessmentId) });

export const pipelineStagesQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("pipeline", assessmentId), queryFn: () => pipelineService.stages(assessmentId) });

export const stageLogQuery = (stageId: ID) =>
  queryOptions({ queryKey: key("pipeline-log", stageId), queryFn: () => pipelineService.stageLog(stageId) });

export const approvalsQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("approvals", assessmentId), queryFn: () => approvalService.list(assessmentId) });

export const releaseCommentsQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("comments", assessmentId), queryFn: () => approvalService.comments(assessmentId) });

/* Criteria families all share one contract shape. */
export const criteriaServices = {
  "business-validation": businessValidationService,
  accessibility: accessibilityService,
  seo: seoService,
  performance: performanceService,
  compliance: releaseComplianceService,
} satisfies Record<string, CriteriaService>;

export type CriteriaFamily = keyof typeof criteriaServices;

export const criteriaChecksQuery = (family: CriteriaFamily, assessmentId: ID, params: QueryParams) =>
  queryOptions({
    queryKey: key("criteria", family, assessmentId, params),
    queryFn: () => criteriaServices[family].checks(assessmentId, params),
  });

export const criteriaSummaryQuery = (family: CriteriaFamily, assessmentId: ID) =>
  queryOptions({
    queryKey: key("criteria-summary", family, assessmentId),
    queryFn: () => criteriaServices[family].summary(assessmentId),
  });

export const webVitalsQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("web-vitals", assessmentId), queryFn: () => performanceService.webVitals(assessmentId) });

export const performanceBudgetsQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("budgets", assessmentId), queryFn: () => performanceService.budgets(assessmentId) });

export const complianceFrameworksQuery = (assessmentId: ID) =>
  queryOptions({
    queryKey: key("frameworks", assessmentId),
    queryFn: () => releaseComplianceService.frameworks(assessmentId),
  });

export const risksQuery = (assessmentId: ID, params: QueryParams) =>
  queryOptions({ queryKey: key("risks", assessmentId, params), queryFn: () => riskService.list(assessmentId, params) });

export const riskHeatmapQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("risk-heatmap", assessmentId), queryFn: () => riskService.heatmap(assessmentId) });

export const riskDistributionQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("risk-distribution", assessmentId), queryFn: () => riskService.distribution(assessmentId) });

export const checklistQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("checklist", assessmentId), queryFn: () => deploymentChecklistService.list(assessmentId) });

export const checklistProgressQuery = (assessmentId: ID) =>
  queryOptions({
    queryKey: key("checklist-progress", assessmentId),
    queryFn: () => deploymentChecklistService.progress(assessmentId),
  });

export const certificateQuery = (assessmentId: ID) =>
  queryOptions({ queryKey: key("certificate", assessmentId), queryFn: () => certificateService.forAssessment(assessmentId) });

export const certificatesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("certificates", params), queryFn: () => certificateService.list(params) });

export const releaseHistoryQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("history", params), queryFn: () => releaseHistoryService.list(params) });

export const releaseTimelineQuery = (limit = 12) =>
  queryOptions({ queryKey: key("timeline", limit), queryFn: () => releaseHistoryService.timeline(limit) });

export const versionComparisonQuery = (baseId: ID, targetId: ID) =>
  queryOptions({
    queryKey: key("compare", baseId, targetId),
    queryFn: () => releaseHistoryService.compare(baseId, targetId),
    enabled: Boolean(baseId && targetId),
  });

export const evidenceQuery = (assessmentId: ID, params: QueryParams) =>
  queryOptions({ queryKey: key("evidence", assessmentId, params), queryFn: () => releaseEvidenceService.list(assessmentId, params) });

export const releaseReportsQuery = () =>
  queryOptions({ queryKey: key("reports"), queryFn: () => releaseReportService.definitions() });

export const releasePoliciesQuery = () =>
  queryOptions({ queryKey: key("policies"), queryFn: () => releaseSettingsService.policies() });
