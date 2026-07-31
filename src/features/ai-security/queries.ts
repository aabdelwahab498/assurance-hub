/**
 * TanStack Query options for the AI Security Intelligence workspaces
 * (AI Analysis + Fix Center). Every option resolves a shared service
 * contract from `@/services/ai-security` — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import type { ApprovalStatus, ExportFormat } from "@/shared/enums";
import {
  aiDashboardService,
  aiFindingService,
  aiRecommendationService,
  aiRemediationService,
  aiReportService,
  aiSettingsService,
  aiTimelineService,
  attackChainService,
  developerAssistantService,
  evidenceExplorerService,
  executiveAssistantService,
  investigationService,
  knowledgeService,
  riskMatrixService,
  rootCauseService,
  threatModelService,
} from "@/services/ai-security";
import type { InvestigationStatus } from "@/services/ai-security/types";

const key = (...parts: unknown[]) => ["ai-security", ...parts];

/* -------------------------------------------------------------- dashboard */

export const aiOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => aiDashboardService.getOverview(range) });

/* --------------------------------------------------------- investigations */

export const investigationsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("investigations", params), queryFn: () => investigationService.list(params) });

export const investigationFacetsQuery = () =>
  queryOptions({ queryKey: key("investigations", "facets"), queryFn: () => investigationService.facets() });

export const investigationDetailQuery = (id: ID) =>
  queryOptions({
    queryKey: key("investigation", id, "detail"),
    queryFn: () => investigationService.detail(id),
    enabled: Boolean(id),
  });

export const relatedInvestigationsQuery = (id: ID) =>
  queryOptions({
    queryKey: key("investigation", id, "related"),
    queryFn: () => investigationService.related(id),
    enabled: Boolean(id),
  });

/* ---------------------------------------------------------------- findings */

export const aiFindingsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("findings", params), queryFn: () => aiFindingService.list(params) });

/* -------------------------------------------------------------- root cause */

export const rootCauseQuery = (investigationId: ID) =>
  queryOptions({
    queryKey: key("root-cause", investigationId),
    queryFn: () => rootCauseService.get(investigationId),
    enabled: Boolean(investigationId),
  });

/* --------------------------------------------------------- threat models */

export const threatModelsQuery = () =>
  queryOptions({ queryKey: key("threat-models"), queryFn: () => threatModelService.list() });

export const threatModelQuery = (id: ID) =>
  queryOptions({ queryKey: key("threat-model", id), queryFn: () => threatModelService.get(id), enabled: Boolean(id) });

/* --------------------------------------------------------- attack chains */

export const attackChainsQuery = (investigationId: ID) =>
  queryOptions({
    queryKey: key("attack-chains", investigationId),
    queryFn: () => attackChainService.byInvestigation(investigationId),
    enabled: Boolean(investigationId),
  });

/* -------------------------------------------------------- recommendations */

export const recommendationsByInvestigationQuery = (investigationId: ID) =>
  queryOptions({
    queryKey: key("recommendations", "investigation", investigationId),
    queryFn: () => aiRecommendationService.byInvestigation(investigationId),
    enabled: Boolean(investigationId),
  });

export const recommendationsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("recommendations", params), queryFn: () => aiRecommendationService.list(params) });

/* -------------------------------------------------------------- remediation */

export const remediationPlansQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("remediation", params), queryFn: () => aiRemediationService.list(params) });

export const remediationPlanQuery = (id: ID) =>
  queryOptions({ queryKey: key("remediation", id), queryFn: () => aiRemediationService.get(id), enabled: Boolean(id) });

/* ------------------------------------------------------------- risk matrix */

export const riskMatrixQuery = (params: QueryParams = {}) =>
  queryOptions({ queryKey: key("risk-matrix", params), queryFn: () => riskMatrixService.get(params) });

/* --------------------------------------------------------------- knowledge */

export const knowledgeQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("knowledge", params), queryFn: () => knowledgeService.list(params) });

export const knowledgeSourcesQuery = () =>
  queryOptions({ queryKey: key("knowledge", "sources"), queryFn: () => knowledgeService.sources() });

/* ---------------------------------------------------------------- evidence */

export const evidenceQuery = (investigationId: ID, params: QueryParams = {}) =>
  queryOptions({
    queryKey: key("evidence", investigationId, params),
    queryFn: () => evidenceExplorerService.list(investigationId, params),
    enabled: Boolean(investigationId),
  });

export const timelineQuery = (investigationId: ID) =>
  queryOptions({
    queryKey: key("timeline", investigationId),
    queryFn: () => aiTimelineService.list(investigationId),
    enabled: Boolean(investigationId),
  });

/* ----------------------------------------------------------------- reports */

export const aiReportsQuery = () =>
  queryOptions({ queryKey: key("reports"), queryFn: () => aiReportService.definitions() });

/* ---------------------------------------------------------------- settings */

export const aiSettingsQuery = () =>
  queryOptions({ queryKey: key("settings"), queryFn: () => aiSettingsService.get() });

/* -------------------------------------------------------------- assistants */

export const developerArtifactHistoryQuery = (investigationId: ID) =>
  queryOptions({
    queryKey: key("assistant", "developer", investigationId),
    queryFn: () => developerAssistantService.history(investigationId),
    enabled: Boolean(investigationId),
  });

export const executiveArtifactHistoryQuery = (investigationId: ID) =>
  queryOptions({
    queryKey: key("assistant", "executive", investigationId),
    queryFn: () => executiveAssistantService.history(investigationId),
    enabled: Boolean(investigationId),
  });

export type { InvestigationStatus, ApprovalStatus, ExportFormat };
