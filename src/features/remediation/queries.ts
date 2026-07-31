/**
 * TanStack Query options for the AI Remediation Center.
 * Every option resolves a typed service contract from `@/services/remediation`.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import {
  aiExplanationService,
  diffViewerService,
  findingExplorerService,
  fixWorkspaceService,
  impactAnalysisService,
  learningService,
  patchGeneratorService,
  regressionService,
  remediationDashboardService,
  remediationHistoryService,
  remediationReportService,
  remediationRiskService,
  remediationRootCauseService,
  remediationSettingsService,
  remediationVerificationService,
  sourceExplorerService,
} from "@/services/remediation";
import type { ExplanationAudience } from "@/services/remediation/types";

const key = (...parts: unknown[]) => ["remediation", ...parts];

export const remediationOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => remediationDashboardService.getOverview(range) });

export const remediationRoadmapQuery = () =>
  queryOptions({ queryKey: key("roadmap"), queryFn: () => remediationDashboardService.getRoadmap() });

export const remediationFindingsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("findings", params), queryFn: () => findingExplorerService.list(params) });

export const remediationFindingQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("finding", id),
    queryFn: () => findingExplorerService.get(id as ID),
    enabled: Boolean(id),
  });

export const remediationFacetsQuery = () =>
  queryOptions({ queryKey: key("facets"), queryFn: () => findingExplorerService.facets() });

export const remediationTimelineQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("timeline", id),
    queryFn: () => findingExplorerService.timeline(id as ID),
    enabled: Boolean(id),
  });

export const remediationViewsQuery = () =>
  queryOptions({ queryKey: key("views"), queryFn: () => findingExplorerService.savedViews() });

export const rootCauseAnalysisQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("root-cause", id),
    queryFn: () => remediationRootCauseService.analyze(id as ID),
    enabled: Boolean(id),
  });

export const explanationQuery = (id: ID | undefined, audience: ExplanationAudience) =>
  queryOptions({
    queryKey: key("explanation", id, audience),
    queryFn: () => aiExplanationService.explain(id as ID, audience),
    enabled: Boolean(id),
  });

export const explanationAudiencesQuery = () =>
  queryOptions({ queryKey: key("audiences"), queryFn: () => aiExplanationService.audiences() });

export const sourceTreeQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("source-tree", id),
    queryFn: () => sourceExplorerService.tree(id as ID),
    enabled: Boolean(id),
  });

export const sourceFileQuery = (id: ID | undefined, path: string | undefined) =>
  queryOptions({
    queryKey: key("source-file", id, path),
    queryFn: () => sourceExplorerService.file(id as ID, path as string),
    enabled: Boolean(id && path),
  });

export const fixDiffQuery = (id: ID | undefined, optionId?: ID) =>
  queryOptions({
    queryKey: key("diff", id, optionId),
    queryFn: () => diffViewerService.diff(id as ID, optionId),
    enabled: Boolean(id),
  });

export const fixProposalQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("fix", id),
    queryFn: () => fixWorkspaceService.proposal(id as ID),
    enabled: Boolean(id),
  });

export const patchBundleQuery = (id: ID | undefined, optionId?: ID) =>
  queryOptions({
    queryKey: key("patch", id, optionId),
    queryFn: () => patchGeneratorService.build(id as ID, optionId),
    enabled: Boolean(id),
  });

export const verificationHistoryQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("verification", id),
    queryFn: () => remediationVerificationService.history(id as ID),
    enabled: Boolean(id),
  });

export const regressionQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("regression", id),
    queryFn: () => regressionService.analyze(id as ID),
    enabled: Boolean(id),
  });

export const riskAnalysisQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("risk", id),
    queryFn: () => remediationRiskService.analyze(id as ID),
    enabled: Boolean(id),
  });

export const riskMatrixQuery = () =>
  queryOptions({ queryKey: key("risk-matrix"), queryFn: () => remediationRiskService.matrix() });

export const impactAnalysisQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("impact", id),
    queryFn: () => impactAnalysisService.analyze(id as ID),
    enabled: Boolean(id),
  });

export const relatedFindingsQuery = (id: ID | undefined) =>
  queryOptions({
    queryKey: key("related", id),
    queryFn: () => impactAnalysisService.related(id as ID),
    enabled: Boolean(id),
  });

export const learningQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("learning", params), queryFn: () => learningService.list(params) });

export const remediationHistoryQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("history", params), queryFn: () => remediationHistoryService.list(params) });

export const remediationReportsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("reports", params), queryFn: () => remediationReportService.list(params) });

export const remediationSettingsQuery = () =>
  queryOptions({ queryKey: key("settings"), queryFn: () => remediationSettingsService.get() });
