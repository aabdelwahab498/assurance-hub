/** Release Readiness Center — queries. */
import type { ID, Query, QueryParams } from "../common";
import type { ReleasePolicy } from "./models";

export type GetReleaseOverviewQuery = Query<"release.dashboard.getOverview", { range?: "7d" | "30d" | "90d" }>;
export type ListAssessmentsQuery = Query<"release.assessments.list", { params?: QueryParams }>;
export type GetAssessmentByIdQuery = Query<"release.assessments.getById", { id: ID }>;
export type GetCurrentAssessmentQuery = Query<"release.assessments.getCurrent", Record<string, never>>;
export type GetReadinessScoreQuery = Query<"release.readiness.get", { assessmentId: ID }>;
export type ListQualityGatesQuery = Query<"release.gates.list", { assessmentId: ID }>;
export type ListPipelineStagesQuery = Query<"release.pipeline.stages", { assessmentId: ID }>;
export type ListApprovalsQuery = Query<"release.approvals.list", { assessmentId: ID }>;
export type ListCriteriaChecksQuery = Query<"release.criteria.list", { assessmentId: ID; params?: QueryParams }>;
export type ListRisksQuery = Query<"release.risks.list", { assessmentId: ID; params?: QueryParams }>;
export type ListDeploymentChecklistQuery = Query<"release.checklist.list", { assessmentId: ID }>;
export type ListCertificatesQuery = Query<"release.certificates.list", { params?: QueryParams }>;
export type ListReleaseHistoryQuery = Query<"release.history.list", { params?: QueryParams }>;
export type ListReleasePoliciesQuery = Query<"release.policies.list", { category?: ReleasePolicy["category"] }>;

export type ReleaseQuery =
  | GetReleaseOverviewQuery | ListAssessmentsQuery | GetAssessmentByIdQuery | GetCurrentAssessmentQuery
  | GetReadinessScoreQuery | ListQualityGatesQuery | ListPipelineStagesQuery | ListApprovalsQuery
  | ListCriteriaChecksQuery | ListRisksQuery | ListDeploymentChecklistQuery | ListCertificatesQuery
  | ListReleaseHistoryQuery | ListReleasePoliciesQuery;
