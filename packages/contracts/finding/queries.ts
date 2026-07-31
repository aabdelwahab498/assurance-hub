/** Finding module — read-side queries. */
import type { ID, Query, QueryParams } from "../common";
import type { FindingSource } from "./enums";

export type ListFindingsQuery = Query<"finding.list", { source?: FindingSource; params?: QueryParams }>;
export type GetFindingByIdQuery = Query<"finding.getById", { id: ID }>;
export type GetFindingFacetsQuery = Query<"finding.facets", { source?: FindingSource }>;
export type GetFindingTimelineQuery = Query<"finding.timeline", { id: ID }>;
export type ListFindingDuplicatesQuery = Query<"finding.duplicates.list", { findingId: ID }>;
export type ListFindingSuppressionsQuery = Query<"finding.suppressions.list", { params?: QueryParams }>;
export type ListSavedFindingViewsQuery = Query<"finding.views.list", Record<string, never>>;

export type FindingQuery =
  | ListFindingsQuery
  | GetFindingByIdQuery
  | GetFindingFacetsQuery
  | GetFindingTimelineQuery
  | ListFindingDuplicatesQuery
  | ListFindingSuppressionsQuery
  | ListSavedFindingViewsQuery;
