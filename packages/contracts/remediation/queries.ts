/** Remediation module — read-side queries. */
import type { ID, Query, QueryParams } from "../common";
import type { ExplanationAudience } from "./enums";

export type GetRemediationOverviewQuery = Query<"remediation.overview.get", Record<string, never>>;
export type GetRoadmapQuery = Query<"remediation.roadmap.get", Record<string, never>>;
export type AnalyzeRootCauseQuery = Query<"remediation.rootCause.analyze", { findingId: ID }>;
export type ExplainFindingQuery = Query<
  "remediation.explanation.get",
  { findingId: ID; audience: ExplanationAudience }
>;
export type GetSourceTreeQuery = Query<"remediation.source.tree", { findingId: ID }>;
export type GetSourceFileQuery = Query<"remediation.source.file", { findingId: ID; path: string }>;
export type GetDiffQuery = Query<"remediation.diff.get", { findingId: ID; optionId?: ID }>;
export type GetFixProposalQuery = Query<"remediation.fix.proposal", { findingId: ID }>;
export type GetVerificationHistoryQuery = Query<"remediation.verification.history", { findingId: ID }>;
export type AnalyzeRegressionQuery = Query<"remediation.regression.analyze", { findingId: ID }>;
export type AnalyzeRiskQuery = Query<"remediation.risk.analyze", { findingId: ID }>;
export type GetRiskMatrixQuery = Query<"remediation.risk.matrix", Record<string, never>>;
export type AnalyzeImpactQuery = Query<"remediation.impact.analyze", { findingId: ID }>;
export type GetRelatedFindingsQuery = Query<"remediation.impact.related", { findingId: ID }>;
export type ListLearningEntriesQuery = Query<"remediation.learning.list", { params?: QueryParams }>;
export type ListRemediationHistoryQuery = Query<"remediation.history.list", { params?: QueryParams }>;
export type ListRemediationReportsQuery = Query<"remediation.report.list", { params?: QueryParams }>;
export type GetRemediationSettingsQuery = Query<"remediation.settings.get", Record<string, never>>;

export type RemediationQuery =
  | GetRemediationOverviewQuery
  | GetRoadmapQuery
  | AnalyzeRootCauseQuery
  | ExplainFindingQuery
  | GetSourceTreeQuery
  | GetSourceFileQuery
  | GetDiffQuery
  | GetFixProposalQuery
  | GetVerificationHistoryQuery
  | AnalyzeRegressionQuery
  | AnalyzeRiskQuery
  | GetRiskMatrixQuery
  | AnalyzeImpactQuery
  | GetRelatedFindingsQuery
  | ListLearningEntriesQuery
  | ListRemediationHistoryQuery
  | ListRemediationReportsQuery
  | GetRemediationSettingsQuery;
