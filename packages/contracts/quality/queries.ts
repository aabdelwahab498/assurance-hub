/** Quality module — read-side queries. */
import type { Query, QueryParams } from "../common";

export type GetQualityOverviewQuery = Query<"quality.overview.get", { range?: "7d" | "30d" | "90d" }>;
export type ListQualityIssuesQuery = Query<"quality.issues.list", { params?: QueryParams }>;
export type ListQualityHotspotsQuery = Query<"quality.hotspots.list", { params?: QueryParams }>;
export type ListQualityGateRulesQuery = Query<"quality.gate.rules", Record<string, never>>;
export type ListQualityRulesetsQuery = Query<"quality.gate.rulesets", Record<string, never>>;

export type QualityQuery =
  | GetQualityOverviewQuery
  | ListQualityIssuesQuery
  | ListQualityHotspotsQuery
  | ListQualityGateRulesQuery
  | ListQualityRulesetsQuery;
