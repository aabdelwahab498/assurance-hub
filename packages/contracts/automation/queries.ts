/** Automation module — read-side queries. */
import type { ID, Query, QueryParams } from "../common";

export type GetAutomationOverviewQuery = Query<"automation.overview.get", Record<string, never>>;

export type ListSuitesQuery = Query<"automation.suite.list", { params?: QueryParams }>;
export type GetSuiteQuery = Query<"automation.suite.get", { id: ID }>;

export type ListCasesQuery = Query<"automation.case.list", { suiteId?: ID; params?: QueryParams }>;
export type GetCaseQuery = Query<"automation.case.get", { id: ID }>;

export type ListPlansQuery = Query<"automation.plan.list", { params?: QueryParams }>;
export type GetPlanQuery = Query<"automation.plan.get", { id: ID }>;

export type ListRunsQuery = Query<"automation.run.list", { params?: QueryParams }>;
export type GetRunQuery = Query<"automation.run.get", { id: ID }>;
export type GetExecutionDetailQuery = Query<"automation.run.executionDetail", { id: ID }>;
export type CompareRunsQuery = Query<"automation.run.compare", { baselineRunId: ID; candidateRunId: ID }>;

export type ListQueueQuery = Query<"automation.queue.list", Record<string, never>>;

export type ListSchedulesQuery = Query<"automation.schedule.list", { params?: QueryParams }>;
export type GetScheduleQuery = Query<"automation.schedule.get", { id: ID }>;

export type ListEnvironmentsQuery = Query<"automation.environment.list", { params?: QueryParams }>;
export type GetEnvironmentQuery = Query<"automation.environment.get", { id: ID }>;

export type ListBrowsersQuery = Query<"automation.browser.list", Record<string, never>>;
export type ListDevicesQuery = Query<"automation.device.list", Record<string, never>>;

export type ListArtifactsQuery = Query<"automation.artifact.list", { runId?: ID; params?: QueryParams }>;
export type GetArtifactQuery = Query<"automation.artifact.get", { id: ID }>;

export type ListAiGenerationsQuery = Query<"automation.ai.generations.list", { params?: QueryParams }>;
export type GetAiGenerationQuery = Query<"automation.ai.generations.get", { id: ID }>;
export type ListAiSuggestionsQuery = Query<"automation.ai.suggestions.list", { params?: QueryParams }>;

export type ListAutomationReportsQuery = Query<"automation.report.list", { params?: QueryParams }>;
export type GetAutomationReportQuery = Query<"automation.report.get", { id: ID }>;

export type GetAutomationSettingsQuery = Query<"automation.settings.get", Record<string, never>>;

export type AutomationQuery =
  | GetAutomationOverviewQuery
  | ListSuitesQuery
  | GetSuiteQuery
  | ListCasesQuery
  | GetCaseQuery
  | ListPlansQuery
  | GetPlanQuery
  | ListRunsQuery
  | GetRunQuery
  | GetExecutionDetailQuery
  | CompareRunsQuery
  | ListQueueQuery
  | ListSchedulesQuery
  | GetScheduleQuery
  | ListEnvironmentsQuery
  | GetEnvironmentQuery
  | ListBrowsersQuery
  | ListDevicesQuery
  | ListArtifactsQuery
  | GetArtifactQuery
  | ListAiGenerationsQuery
  | GetAiGenerationQuery
  | ListAiSuggestionsQuery
  | ListAutomationReportsQuery
  | GetAutomationReportQuery
  | GetAutomationSettingsQuery;
