/** SEO module — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, IssueStatus, Paginated, QueryParams, TimeSeriesPoint } from "../common";
import type { AdvisorKind, SchemaTypeName, TaskStatus } from "./enums";
import type {
  AccessibilityMatrixCell, AccessibilityViolation, AdvisorRequest, AdvisorSuggestion, AiExplanation, AiReadinessReport,
  AnalyzedPage, AuditComparison, AuditDraft, AuditLogLine, BeforeAfter, BrokenLink, Competitor, CompetitorComparison,
  ContentAnalysis, CrawlStat, DuplicateGroup, IndexabilityRow, InternalLinkNode, KeywordIntent, MediaAsset,
  OptimizationTask, RecheckResult, RedirectChain, ReportRequest, ResourceBreakdown, SchemaCoverage, SchemaEntity,
  SeoAudit, SeoIssue, SeoOverview, SeoReport, SeoScoreSet, SeoSettings, TaskBoardColumn, TechnicalCheck,
  TechnicalCheckGroup, TrendSeries, VisibilityHealth, WebVital,
} from "./models";
import type { MetricCardModel } from "../common";
import type { IssueEvent } from "./models";

export interface SeoDashboardService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/overview` */
  getOverview(range: "7d" | "30d" | "90d"): Promise<SeoOverview>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/scores` */
  getScoreSet(auditId?: ID): Promise<SeoScoreSet>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/trends` */
  getTrends(metrics: TrendSeries["metric"][], range: "7d" | "30d" | "90d"): Promise<TrendSeries[]>;
}

export interface SeoAuditService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/audits` */
  list(params: QueryParams): Promise<Paginated<SeoAudit>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/audits/{id}` */
  getById(id: ID): Promise<SeoAudit>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/audits` */
  create(draft: AuditDraft): Promise<SeoAudit>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/audits/{id}/run` */
  run(id: ID): Promise<SeoAudit>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/audits/{id}/pause` */
  pause(id: ID): Promise<SeoAudit>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/audits/{id}/resume` */
  resume(id: ID): Promise<SeoAudit>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/audits/{id}/cancel` */
  cancel(id: ID): Promise<SeoAudit>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/audits/{id}/save` */
  save(id: ID, saved: boolean): Promise<SeoAudit>;
  /** Requires `Permission.ProjectDelete`. `DELETE /api/v1/seo/audits/{id}` */
  remove(id: ID): Promise<void>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/audits/{id}/logs` */
  logs(id: ID): Promise<AuditLogLine[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/audits/compare` */
  compare(baselineId: ID, candidateId: ID): Promise<AuditComparison>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/audits/{id}/pages` */
  pages(id: ID, params: QueryParams): Promise<Paginated<AnalyzedPage>>;
}

export interface TechnicalSeoService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/technical/{auditId}/checks` */
  checks(auditId: ID): Promise<TechnicalCheck[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/technical/{auditId}/groups/{group}` */
  group(auditId: ID, group: TechnicalCheckGroup, params: QueryParams): Promise<Paginated<SeoIssue>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/technical/{auditId}/redirect-chains` */
  redirectChains(auditId: ID): Promise<RedirectChain[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/technical/{auditId}/duplicates` */
  duplicates(auditId: ID): Promise<DuplicateGroup[]>;
}

export interface ContentIntelligenceService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/content/{auditId}` */
  list(auditId: ID, params: QueryParams): Promise<Paginated<ContentAnalysis>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/content/pages/{pageId}` */
  getByPage(pageId: ID): Promise<ContentAnalysis>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/content/{auditId}/keyword-intents` */
  keywordIntents(auditId: ID): Promise<KeywordIntent[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/content/{auditId}/duplicates` */
  duplicates(auditId: ID): Promise<DuplicateGroup[]>;
}

export interface AiSeoAdvisorService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/advisor/suggestions` */
  list(params: QueryParams): Promise<Paginated<AdvisorSuggestion>>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/advisor/generate` */
  generate(request: AdvisorRequest): Promise<AdvisorSuggestion[]>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/advisor/{id}/accept` */
  accept(id: ID): Promise<AdvisorSuggestion>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/advisor/{id}/reject` */
  reject(id: ID, reason?: string): Promise<AdvisorSuggestion>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/advisor/explain/{subjectId}` */
  explain(subjectId: ID): Promise<AiExplanation>;
}

export interface SchemaService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/schema/entities` */
  entities(params: QueryParams): Promise<Paginated<SchemaEntity>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/schema/coverage` */
  coverage(): Promise<SchemaCoverage[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/schema/entities/{id}` */
  getById(id: ID): Promise<SchemaEntity>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/schema/validate` */
  validate(json: Record<string, unknown>, type: SchemaTypeName): Promise<{ valid: boolean; errors: string[]; warnings: string[] }>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/schema/generate` */
  generate(type: SchemaTypeName, pageId: ID): Promise<SchemaEntity>;
}

export interface SeoPerformanceService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/performance/vitals` */
  vitals(auditId?: ID): Promise<WebVital[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/performance/resources` */
  resources(auditId?: ID): Promise<ResourceBreakdown[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/performance/render-blocking` */
  renderBlocking(auditId?: ID): Promise<ResourceBreakdown[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/performance/media` */
  media(params: QueryParams): Promise<Paginated<MediaAsset>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/performance/timeline` */
  timeline(auditId?: ID): Promise<TimeSeriesPoint[]>;
}

export interface SeoAccessibilityService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/accessibility/violations` */
  violations(params: QueryParams): Promise<Paginated<AccessibilityViolation>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/accessibility/matrix` */
  matrix(): Promise<AccessibilityMatrixCell[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/accessibility/summary` */
  summary(): Promise<MetricCardModel[]>;
}

export interface SearchVisibilityService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/visibility/indexability` */
  indexability(params: QueryParams): Promise<Paginated<IndexabilityRow>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/visibility/crawl-stats` */
  crawlStats(range: "7d" | "30d" | "90d"): Promise<CrawlStat[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/visibility/broken-links` */
  brokenLinks(params: QueryParams): Promise<Paginated<BrokenLink>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/visibility/internal-links` */
  internalLinks(params: QueryParams): Promise<Paginated<InternalLinkNode>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/visibility/health` */
  health(): Promise<VisibilityHealth>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/visibility/ai-readiness` */
  aiReadiness(): Promise<AiReadinessReport>;
}

export interface OptimizationTaskService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/tasks` */
  list(params: QueryParams): Promise<Paginated<OptimizationTask>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/tasks/board` */
  board(): Promise<TaskBoardColumn[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/tasks/{id}` */
  getById(id: ID): Promise<OptimizationTask>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/tasks/from-issue/{issueId}` */
  createFromIssue(issueId: ID, overrides?: Partial<OptimizationTask>): Promise<OptimizationTask>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/tasks/{id}` */
  update(id: ID, patch: Partial<OptimizationTask>): Promise<OptimizationTask>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/tasks/{id}/status` */
  setStatus(id: ID, status: TaskStatus, note?: string): Promise<OptimizationTask>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/tasks/{id}/assign` */
  assign(id: ID, ownerId: ID, ownerName: string): Promise<OptimizationTask>;
  /** Requires `Permission.ProjectDelete`. `DELETE /api/v1/seo/tasks/{id}` */
  remove(id: ID): Promise<void>;
}

export interface SeoIssueService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/issues` */
  list(params: QueryParams): Promise<Paginated<SeoIssue>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/issues/{id}` */
  getById(id: ID): Promise<SeoIssue>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/issues/{id}/status` */
  setStatus(id: ID, status: IssueStatus, note?: string): Promise<SeoIssue>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/issues/{id}/assign` */
  assign(id: ID, assigneeId: ID, assigneeName: string): Promise<SeoIssue>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/issues/{id}/recheck` */
  recheck(id: ID): Promise<RecheckResult>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/issues/{id}/compare` */
  compare(id: ID): Promise<BeforeAfter>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/issues/{id}/history` */
  history(id: ID): Promise<IssueEvent[]>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/issues/bulk-status` */
  bulkStatus(ids: ID[], status: IssueStatus): Promise<SeoIssue[]>;
}

export interface CompetitorService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/seo/competitors` */
  list(params: QueryParams): Promise<Paginated<Competitor>>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/seo/competitors` */
  add(input: { name: string; domain: string }): Promise<Competitor>;
  /** Requires `Permission.ProjectDelete`. `DELETE /api/v1/seo/competitors/{id}` */
  remove(id: ID): Promise<void>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/seo/competitors/{id}/track` */
  track(id: ID, tracked: boolean): Promise<Competitor>;
  /** Requires `Permission.ProjectRead`. `POST /api/v1/seo/competitors/compare` */
  compare(ids: ID[]): Promise<CompetitorComparison>;
}

export interface SeoReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/seo/reports` */
  list(params: QueryParams): Promise<Paginated<SeoReport>>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/seo/reports/generate` */
  generate(request: ReportRequest): Promise<SeoReport>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/seo/reports/{id}/download` */
  download(id: ID): Promise<Blob>;
  /** Requires `Permission.ProjectDelete`. `DELETE /api/v1/seo/reports/{id}` */
  remove(id: ID): Promise<void>;
}

export interface SeoSettingsService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/seo/settings` */
  get(): Promise<SeoSettings>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/seo/settings` */
  update(patch: Partial<SeoSettings>): Promise<SeoSettings>;
}

export type { ExportFormat };
