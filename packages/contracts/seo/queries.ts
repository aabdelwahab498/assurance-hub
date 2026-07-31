import type { ID, Query, QueryParams } from "../common";
export type GetSeoOverviewQuery = Query<"seo.dashboard.getOverview", { range: "7d" | "30d" | "90d" }>;
export type ListAuditsQuery = Query<"seo.audits.list", { params?: QueryParams }>;
export type GetAuditByIdQuery = Query<"seo.audits.getById", { id: ID }>;
export type ListSeoIssuesQuery = Query<"seo.issues.list", { params?: QueryParams }>;
export type ListOptimizationTasksQuery = Query<"seo.tasks.list", { params?: QueryParams }>;
export type ListCompetitorsQuery = Query<"seo.competitors.list", { params?: QueryParams }>;
export type ListSeoReportsQuery = Query<"seo.reports.list", { params?: QueryParams }>;
export type SeoQuery =
  | GetSeoOverviewQuery | ListAuditsQuery | GetAuditByIdQuery | ListSeoIssuesQuery
  | ListOptimizationTasksQuery | ListCompetitorsQuery | ListSeoReportsQuery;
