/**
 * TanStack Query options for the SEO & Digital Experience Intelligence Center.
 * Every option resolves a typed service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import type { SchemaTypeName, TechnicalCheckGroup, TrendSeries } from "@/services/seo/types";
import {
  accessibilityService,
  aiSeoAdvisorService,
  competitorService,
  contentIntelligenceService,
  optimizationTaskService,
  performanceService,
  schemaService,
  searchVisibilityService,
  seoAuditService,
  seoDashboardService,
  seoIssueService,
  seoReportService,
  seoSettingsService,
  technicalSeoService,
} from "@/services/seo";

export type TimeRange = "7d" | "30d" | "90d";

const key = (...parts: unknown[]) => ["seo", ...parts];

/* dashboard */
export const seoOverviewQuery = (range: TimeRange = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => seoDashboardService.getOverview(range) });

export const seoScoresQuery = (auditId?: ID) =>
  queryOptions({ queryKey: key("scores", auditId ?? "current"), queryFn: () => seoDashboardService.getScoreSet(auditId) });

export const seoTrendsQuery = (metrics: TrendSeries["metric"][], range: TimeRange = "30d") =>
  queryOptions({ queryKey: key("trends", metrics, range), queryFn: () => seoDashboardService.getTrends(metrics, range) });

/* audits */
export const seoAuditsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("audits", params), queryFn: () => seoAuditService.list(params) });

export const seoAuditQuery = (id: ID) =>
  queryOptions({ queryKey: key("audit", id), queryFn: () => seoAuditService.getById(id), enabled: Boolean(id) });

export const seoAuditLogsQuery = (id: ID, live = false) =>
  queryOptions({
    queryKey: key("audit-logs", id),
    queryFn: () => seoAuditService.logs(id),
    enabled: Boolean(id),
    refetchInterval: live ? 4000 : false,
  });

export const seoAuditPagesQuery = (id: ID, params: QueryParams) =>
  queryOptions({ queryKey: key("audit-pages", id, params), queryFn: () => seoAuditService.pages(id, params), enabled: Boolean(id) });

export const seoAuditComparisonQuery = (baselineId: ID, candidateId: ID) =>
  queryOptions({
    queryKey: key("audit-compare", baselineId, candidateId),
    queryFn: () => seoAuditService.compare(baselineId, candidateId),
    enabled: Boolean(baselineId && candidateId),
  });

/* technical */
export const technicalChecksQuery = (auditId: ID) =>
  queryOptions({ queryKey: key("technical", "checks", auditId), queryFn: () => technicalSeoService.checks(auditId) });

export const technicalGroupQuery = (auditId: ID, group: TechnicalCheckGroup, params: QueryParams) =>
  queryOptions({ queryKey: key("technical", group, params), queryFn: () => technicalSeoService.group(auditId, group, params) });

export const redirectChainsQuery = (auditId: ID) =>
  queryOptions({ queryKey: key("technical", "redirects", auditId), queryFn: () => technicalSeoService.redirectChains(auditId) });

export const duplicateUrlsQuery = (auditId: ID) =>
  queryOptions({ queryKey: key("technical", "duplicates", auditId), queryFn: () => technicalSeoService.duplicates(auditId) });

/* content */
export const contentAnalysesQuery = (auditId: ID, params: QueryParams) =>
  queryOptions({ queryKey: key("content", params), queryFn: () => contentIntelligenceService.list(auditId, params) });

export const contentAnalysisQuery = (pageId: ID) =>
  queryOptions({ queryKey: key("content", pageId), queryFn: () => contentIntelligenceService.getByPage(pageId), enabled: Boolean(pageId) });

export const keywordIntentsQuery = (auditId: ID) =>
  queryOptions({ queryKey: key("content", "keywords", auditId), queryFn: () => contentIntelligenceService.keywordIntents(auditId) });

export const contentDuplicatesQuery = (auditId: ID) =>
  queryOptions({ queryKey: key("content", "duplicates", auditId), queryFn: () => contentIntelligenceService.duplicates(auditId) });

/* advisor */
export const advisorSuggestionsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("advisor", params), queryFn: () => aiSeoAdvisorService.list(params) });

export const advisorExplanationQuery = (subjectId: ID) =>
  queryOptions({ queryKey: key("advisor", "explain", subjectId), queryFn: () => aiSeoAdvisorService.explain(subjectId), enabled: Boolean(subjectId) });

/* schema */
export const schemaEntitiesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("schema", params), queryFn: () => schemaService.entities(params) });

export const schemaCoverageQuery = () =>
  queryOptions({ queryKey: key("schema", "coverage"), queryFn: () => schemaService.coverage() });

export const schemaEntityQuery = (id: ID) =>
  queryOptions({ queryKey: key("schema", "entity", id), queryFn: () => schemaService.getById(id), enabled: Boolean(id) });

export type SchemaGenerateInput = { type: SchemaTypeName; pageId: ID };

/* performance */
export const webVitalsQuery = () =>
  queryOptions({ queryKey: key("performance", "vitals"), queryFn: () => performanceService.vitals() });

export const resourceBreakdownQuery = () =>
  queryOptions({ queryKey: key("performance", "resources"), queryFn: () => performanceService.resources() });

export const renderBlockingQuery = () =>
  queryOptions({ queryKey: key("performance", "render-blocking"), queryFn: () => performanceService.renderBlocking() });

export const mediaAssetsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("performance", "media", params), queryFn: () => performanceService.media(params) });

export const performanceTimelineQuery = () =>
  queryOptions({ queryKey: key("performance", "timeline"), queryFn: () => performanceService.timeline() });

/* accessibility */
export const a11yViolationsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("a11y", "violations", params), queryFn: () => accessibilityService.violations(params) });

export const a11yMatrixQuery = () =>
  queryOptions({ queryKey: key("a11y", "matrix"), queryFn: () => accessibilityService.matrix() });

export const a11ySummaryQuery = () =>
  queryOptions({ queryKey: key("a11y", "summary"), queryFn: () => accessibilityService.summary() });

/* search visibility */
export const indexabilityQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("visibility", "indexability", params), queryFn: () => searchVisibilityService.indexability(params) });

export const crawlStatsQuery = (range: TimeRange = "30d") =>
  queryOptions({ queryKey: key("visibility", "crawl", range), queryFn: () => searchVisibilityService.crawlStats(range) });

export const brokenLinksQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("visibility", "broken", params), queryFn: () => searchVisibilityService.brokenLinks(params) });

export const internalLinksQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("visibility", "internal", params), queryFn: () => searchVisibilityService.internalLinks(params) });

export const visibilityHealthQuery = () =>
  queryOptions({ queryKey: key("visibility", "health"), queryFn: () => searchVisibilityService.health() });

export const aiReadinessQuery = () =>
  queryOptions({ queryKey: key("visibility", "ai-readiness"), queryFn: () => searchVisibilityService.aiReadiness() });

/* issues */
export const seoIssuesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("issues", params), queryFn: () => seoIssueService.list(params) });

export const seoIssueQuery = (id: ID) =>
  queryOptions({ queryKey: key("issue", id), queryFn: () => seoIssueService.getById(id), enabled: Boolean(id) });

export const seoIssueHistoryQuery = (id: ID) =>
  queryOptions({ queryKey: key("issue", id, "history"), queryFn: () => seoIssueService.history(id), enabled: Boolean(id) });

export const seoIssueComparisonQuery = (id: ID) =>
  queryOptions({ queryKey: key("issue", id, "compare"), queryFn: () => seoIssueService.compare(id), enabled: Boolean(id) });

/* tasks */
export const optimizationTasksQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("tasks", params), queryFn: () => optimizationTaskService.list(params) });

export const optimizationBoardQuery = () =>
  queryOptions({ queryKey: key("tasks", "board"), queryFn: () => optimizationTaskService.board() });

export const optimizationTaskQuery = (id: ID) =>
  queryOptions({ queryKey: key("task", id), queryFn: () => optimizationTaskService.getById(id), enabled: Boolean(id) });

/* competitors */
export const competitorsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("competitors", params), queryFn: () => competitorService.list(params) });

export const competitorComparisonQuery = (ids: ID[]) =>
  queryOptions({ queryKey: key("competitors", "compare", ids), queryFn: () => competitorService.compare(ids), enabled: ids.length > 0 });

/* reports & settings */
export const seoReportsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("reports", params), queryFn: () => seoReportService.list(params) });

export const seoSettingsQuery = () =>
  queryOptions({ queryKey: key("settings"), queryFn: () => seoSettingsService.get() });

/** Invalidation root for every SEO query. */
export const seoQueryRoot = ["seo"] as const;
