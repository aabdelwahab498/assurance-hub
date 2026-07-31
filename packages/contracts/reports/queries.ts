/** Platform Reports — queries. */
import type { ID, Query, QueryParams } from "../common";

export type ListReportDefinitionsQuery = Query<"reports.definitions.list", Record<string, never>>;
export type GetReportDefinitionByIdQuery = Query<"reports.definitions.getById", { id: ID }>;
export type PreviewReportQuery = Query<"reports.definitions.preview", { id: ID }>;
export type ListScheduledReportsQuery = Query<"reports.scheduled.list", { params?: QueryParams }>;
export type ListGeneratedReportsQuery = Query<"reports.generated.list", { params?: QueryParams }>;

export type ReportsQuery =
  | ListReportDefinitionsQuery | GetReportDefinitionByIdQuery | PreviewReportQuery
  | ListScheduledReportsQuery | ListGeneratedReportsQuery;
