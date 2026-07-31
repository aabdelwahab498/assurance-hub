import type { ID, Query, QueryParams } from "../common";
export type GetAiOverviewQuery = Query<"ai.dashboard.getOverview", { range?: "7d" | "30d" | "90d" }>;
export type ListInvestigationsQuery = Query<"ai.investigations.list", { params?: QueryParams }>;
export type GetInvestigationDetailQuery = Query<"ai.investigations.detail", { id: ID }>;
export type ListAiFindingsQuery = Query<"ai.findings.list", { params?: QueryParams }>;
export type GetRootCauseQuery = Query<"ai.rootCause.get", { investigationId: ID }>;
export type ListThreatModelsQuery = Query<"ai.threatModels.list", Record<string, never>>;
export type ListAttackChainsQuery = Query<"ai.attackChains.list", { params?: QueryParams }>;
export type ListRecommendationsQuery = Query<"ai.recommendations.list", { params?: QueryParams }>;
export type ListRemediationPlansQuery = Query<"ai.remediationPlans.list", { params?: QueryParams }>;
export type GetRiskMatrixQuery = Query<"ai.riskMatrix.get", { params?: QueryParams }>;
export type ListKnowledgeArticlesQuery = Query<"ai.knowledge.list", { params?: QueryParams }>;
export type AiQuery =
  | GetAiOverviewQuery | ListInvestigationsQuery | GetInvestigationDetailQuery | ListAiFindingsQuery | GetRootCauseQuery
  | ListThreatModelsQuery | ListAttackChainsQuery | ListRecommendationsQuery | ListRemediationPlansQuery | GetRiskMatrixQuery
  | ListKnowledgeArticlesQuery;
