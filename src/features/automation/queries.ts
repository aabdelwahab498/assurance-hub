import { queryOptions } from "@tanstack/react-query";
import type { QueryParams } from "@/services/types";
import {
  aiTestGeneratorService,
  artifactService,
  automationDashboardService,
  browserService,
  deviceService,
  environmentService,
  executionService,
  reportService,
  scheduleService,
  testCaseService,
  testSuiteService,
} from "@/services/automation";

export const automationOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({
    queryKey: ["automation", "overview", range],
    queryFn: () => automationDashboardService.getOverview(range),
    staleTime: 30_000,
  });

export const suitesQuery = (params: QueryParams) =>
  queryOptions({
    queryKey: ["automation", "suites", params],
    queryFn: () => testSuiteService.list(params),
  });

export const casesQuery = (params: QueryParams) =>
  queryOptions({
    queryKey: ["automation", "cases", params],
    queryFn: () => testCaseService.list(params),
  });

export const caseQuery = (id: string) =>
  queryOptions({
    queryKey: ["automation", "case", id],
    queryFn: () => testCaseService.getById(id),
  });

export const plansQuery = () =>
  queryOptions({
    queryKey: ["automation", "plans"],
    queryFn: () => testCaseService.listPlans(),
  });

export const runsQuery = (params: QueryParams) =>
  queryOptions({
    queryKey: ["automation", "runs", params],
    queryFn: () => executionService.listRuns(params),
  });

export const runQuery = (id: string) =>
  queryOptions({
    queryKey: ["automation", "run", id],
    queryFn: () => executionService.getRun(id),
  });

export const comparisonQuery = (baselineId: string, candidateId: string) =>
  queryOptions({
    queryKey: ["automation", "compare", baselineId, candidateId],
    queryFn: () => executionService.compare(baselineId, candidateId),
    enabled: Boolean(baselineId && candidateId),
  });

export const queueQuery = () =>
  queryOptions({
    queryKey: ["automation", "queue"],
    queryFn: () => executionService.listQueue(),
    refetchInterval: 15_000,
  });

export const schedulesQuery = (params: QueryParams) =>
  queryOptions({
    queryKey: ["automation", "schedules", params],
    queryFn: () => scheduleService.list(params),
  });

export const environmentsQuery = () =>
  queryOptions({
    queryKey: ["automation", "environments"],
    queryFn: () => environmentService.list(),
  });

export const browsersQuery = () =>
  queryOptions({
    queryKey: ["automation", "browsers"],
    queryFn: () => browserService.list(),
  });

export const devicesQuery = () =>
  queryOptions({
    queryKey: ["automation", "devices"],
    queryFn: () => deviceService.list(),
  });

export const artifactsQuery = (params: QueryParams) =>
  queryOptions({
    queryKey: ["automation", "artifacts", params],
    queryFn: () => artifactService.list(params),
  });

export const reportsQuery = () =>
  queryOptions({
    queryKey: ["automation", "reports"],
    queryFn: () => reportService.list(),
  });

export const suggestionsQuery = () =>
  queryOptions({
    queryKey: ["automation", "suggestions"],
    queryFn: () => aiTestGeneratorService.listSuggestions(),
  });

/* ------------------------------------------------------------------ */
/* Detail lookups used by master-detail workspaces                     */
/* ------------------------------------------------------------------ */

export const suiteQuery = (id: string) =>
  queryOptions({
    queryKey: ["automation", "suite", id],
    queryFn: () => testSuiteService.getById(id),
    enabled: Boolean(id),
  });
