/**
 * SEO & Digital Experience Intelligence — service contracts.
 *
 * Interfaces only. Every entity is intentionally shaped so the upcoming
 * AI Security Intelligence module and the Release Readiness Center can consume
 * issues, recommendations, tasks and reports without a frontend refactor:
 *  - every finding implements `PlatformFinding` (id/severity/category/status)
 *  - every recommendation implements `PlatformRecommendation`
 *  - every task implements `PlatformWorkItem`
 */
import type { ExportFormat, IssueStatus, Priority, Severity } from "@/shared/enums";
import type {
  ID,
  ISODateString,
  MetricCardModel,
  Paginated,
  QueryParams,
  TimeSeriesPoint,
} from "@/shared/types";

/* ------------------------------------------------------------ primitives */

export type SeoCategory =
  | "technical"
  | "content"
  | "performance"
  | "accessibility"
  | "schema"
  | "indexability"
  | "crawlability"
  | "linking"
  | "media"
  | "ai-readiness"
  | "visibility";

export const seoCategories: SeoCategory[] = [
  "technical",
  "content",
  "performance",
  "accessibility",
  "schema",
  "indexability",
  "crawlability",
  "linking",
  "media",
  "ai-readiness",
  "visibility",
];

export type Difficulty = "trivial" | "easy" | "moderate" | "hard";
export type ImpactLevel = "critical" | "high" | "medium" | "low";
export type AuditStatus = "draft" | "queued" | "running" | "paused" | "completed" | "failed" | "cancelled";

/** Cross-module finding contract — shared with Security & Release volumes. */
export interface PlatformFinding {
  id: ID;
  code: string;
  title: string;
  severity: Severity;
  status: IssueStatus;
  detectedAt: ISODateString;
  source: "seo";
}

/** Cross-module recommendation contract. */
export interface PlatformRecommendation {
  id: ID;
  title: string;
  rationale: string;
  difficulty: Difficulty;
  impact: ImpactLevel;
  aiGenerated: boolean;
}

/** Cross-module work item contract consumed by Release Readiness gating. */
export interface PlatformWorkItem {
  id: ID;
  title: string;
  priority: Priority;
  status: TaskStatus;
  progress: number;
  ownerId?: ID;
}

/* ---------------------------------------------------------------- issues */

export interface SeoIssue extends PlatformFinding {
  category: SeoCategory;
  description: string;
  url: string;
  pageId: ID;
  element?: string;
  evidence?: string;
  recommendation: string;
  seoImpact: number;
  effortHours: number;
  difficulty: Difficulty;
  auditId: ID;
  assigneeId?: ID;
  taskId?: ID;
  wcagRef?: string;
  docsUrl?: string;
  occurrences: number;
  firstSeenAt: ISODateString;
  lastCheckedAt: ISODateString;
  before?: string;
  after?: string;
}

export interface IssueEvent {
  id: ID;
  issueId: ID;
  at: ISODateString;
  actor: string;
  action: "detected" | "assigned" | "in-progress" | "resolved" | "rechecked" | "reopened" | "commented";
  note?: string;
}

export interface RecheckResult {
  issueId: ID;
  status: IssueStatus;
  checkedAt: ISODateString;
  scoreDelta: number;
  message: string;
}

export interface BeforeAfter {
  issueId: ID;
  before: { value: string; score: number; capturedAt: ISODateString };
  after: { value: string; score: number; capturedAt: ISODateString };
  improvements: string[];
}

/* ----------------------------------------------------------------- pages */

export interface AnalyzedPage {
  id: ID;
  url: string;
  path: string;
  title: string;
  metaDescription: string;
  canonical: string;
  statusCode: number;
  indexable: boolean;
  robots: string;
  h1Count: number;
  wordCount: number;
  readability: number;
  depth: number;
  inboundLinks: number;
  outboundLinks: number;
  lastCrawledAt: ISODateString;
  scores: SeoScoreSet;
  issueCount: number;
}

export interface SeoScoreSet {
  overall: number;
  technical: number;
  content: number;
  performance: number;
  accessibility: number;
  schema: number;
  aiReadiness: number;
}

/* ---------------------------------------------------------------- audits */

export interface SeoAudit {
  id: ID;
  name: string;
  targetUrl: string;
  environment: string;
  scope: "full-site" | "section" | "single-page" | "sitemap";
  status: AuditStatus;
  progress: number;
  pagesCrawled: number;
  pagesTotal: number;
  startedAt?: ISODateString;
  finishedAt?: ISODateString;
  durationMs?: number;
  createdAt: ISODateString;
  createdBy: string;
  saved: boolean;
  scores: SeoScoreSet;
  issueCounts: Record<Severity, number>;
  tags: string[];
}

export interface AuditDraft {
  name: string;
  targetUrl: string;
  environment: string;
  scope: SeoAudit["scope"];
  maxPages: number;
  includeSubdomains: boolean;
  respectRobots: boolean;
  categories: SeoCategory[];
  tags?: string[];
}

export interface AuditLogLine {
  at: ISODateString;
  level: "info" | "warn" | "error";
  message: string;
}

export interface AuditComparison {
  baseline: SeoAudit;
  candidate: SeoAudit;
  scoreDeltas: Record<keyof SeoScoreSet, number>;
  resolvedIssues: SeoIssue[];
  newIssues: SeoIssue[];
  unchangedCount: number;
}

/* ------------------------------------------------------------- dashboard */

export interface SeoOverview {
  metrics: MetricCardModel[];
  seoTrend: TimeSeriesPoint[];
  performanceTrend: TimeSeriesPoint[];
  issueDistribution: { category: SeoCategory; critical: number; high: number; medium: number; low: number }[];
  topOpportunities: SeoOpportunity[];
  latestAudit: SeoAudit;
  scores: SeoScoreSet;
}

export interface SeoOpportunity {
  id: ID;
  title: string;
  category: SeoCategory;
  affectedPages: number;
  estimatedGain: number;
  difficulty: Difficulty;
  impact: ImpactLevel;
}

/* --------------------------------------------------------- technical seo */

export type TechnicalCheckGroup =
  | "titles"
  | "descriptions"
  | "canonical"
  | "robots"
  | "sitemap"
  | "status-codes"
  | "redirect-chains"
  | "duplicate-urls"
  | "url-structure"
  | "open-graph"
  | "twitter-cards"
  | "manifest"
  | "favicons";

export interface TechnicalCheck {
  id: ID;
  group: TechnicalCheckGroup;
  label: string;
  status: "pass" | "warn" | "fail" | "not-applicable";
  passed: number;
  failed: number;
  warned: number;
  coverage: number;
  detail: string;
  issueIds: ID[];
}

export interface RedirectChain {
  id: ID;
  source: string;
  hops: { url: string; statusCode: number }[];
  finalUrl: string;
  finalStatus: number;
  loop: boolean;
}

export interface DuplicateGroup {
  id: ID;
  signature: string;
  reason: "identical-title" | "identical-content" | "parameterized-url" | "identical-description";
  urls: string[];
  canonicalTarget?: string;
}

/* -------------------------------------------------- content intelligence */

export interface ContentAnalysis {
  pageId: ID;
  url: string;
  title: string;
  headingOutline: HeadingNode[];
  readability: { fleschKincaid: number; grade: string; avgSentenceLength: number; passiveVoicePct: number };
  wordCount: number;
  thin: boolean;
  duplicateOf?: string;
  freshnessDays: number;
  semanticCoverage: number;
  keywordIntents: KeywordIntent[];
  internalLinks: { url: string; anchor: string }[];
  contentScore: number;
}

export interface HeadingNode {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
  children: HeadingNode[];
  issue?: string;
}

export interface KeywordIntent {
  keyword: string;
  intent: "informational" | "navigational" | "commercial" | "transactional";
  coverage: number;
  volume: number;
  difficulty: number;
  ranking?: number;
}

/* -------------------------------------------------------- ai seo advisor */

export type AdvisorKind =
  | "title"
  | "meta-description"
  | "headings"
  | "faq"
  | "structured-data"
  | "content";

export interface AdvisorSuggestion extends PlatformRecommendation {
  kind: AdvisorKind;
  pageId: ID;
  url: string;
  current: string;
  proposed: string;
  estimatedSeoGain: number;
  estimatedMinutes: number;
  confidence: number;
  status: "suggested" | "accepted" | "rejected" | "applied";
  createdAt: ISODateString;
}

export interface AdvisorRequest {
  pageId: ID;
  kinds: AdvisorKind[];
  tone?: "neutral" | "technical" | "marketing";
  keywords?: string[];
}

export interface AiExplanation {
  subjectId: ID;
  summary: string;
  reasoning: string[];
  references: { label: string; url: string }[];
  generatedAt: ISODateString;
}

/* --------------------------------------------------------- schema center */

export type SchemaTypeName =
  | "Organization"
  | "LocalBusiness"
  | "Product"
  | "Article"
  | "FAQPage"
  | "BreadcrumbList"
  | "Review"
  | "VideoObject"
  | "Event"
  | "JobPosting"
  | "Custom";

export interface SchemaEntity {
  id: ID;
  type: SchemaTypeName;
  customName?: string;
  url: string;
  pageId: ID;
  valid: boolean;
  warnings: string[];
  errors: string[];
  requiredCoverage: number;
  recommendedCoverage: number;
  json: Record<string, unknown>;
  detectedAt: ISODateString;
}

export interface SchemaCoverage {
  type: SchemaTypeName;
  detected: number;
  expected: number;
  valid: number;
  coverage: number;
  status: "complete" | "partial" | "missing";
}

/* --------------------------------------------------------- performance */

export type VitalName = "LCP" | "CLS" | "INP" | "TTFB" | "FCP" | "SpeedIndex";

export interface WebVital {
  name: VitalName;
  value: number;
  unit: "ms" | "score" | "s";
  rating: "good" | "needs-improvement" | "poor";
  p75: number;
  budget: number;
  delta: number;
  trend: TimeSeriesPoint[];
}

export interface ResourceBreakdown {
  id: ID;
  kind: "javascript" | "css" | "image" | "font" | "html" | "other";
  label: string;
  bytes: number;
  gzipBytes: number;
  requests: number;
  renderBlocking: boolean;
  budgetBytes: number;
}

export interface MediaAsset {
  id: ID;
  url: string;
  pageUrl: string;
  kind: "image" | "video" | "font";
  format: string;
  bytes: number;
  optimizedBytes: number;
  width?: number;
  height?: number;
  lazyLoaded: boolean;
  responsive: boolean;
  hasWebp: boolean;
  hasAvif: boolean;
  altText?: string;
  compressionScore: number;
}

/* ------------------------------------------------------- accessibility */

export type WcagLevel = "A" | "AA" | "AAA";

export interface AccessibilityViolation extends PlatformFinding {
  rule: string;
  wcagCriterion: string;
  level: WcagLevel;
  group: "aria" | "contrast" | "keyboard" | "alt-text" | "labels" | "headings" | "landmarks" | "focus-order";
  url: string;
  selector: string;
  help: string;
  helpUrl: string;
  nodes: number;
}

export interface AccessibilityMatrixCell {
  criterion: string;
  level: WcagLevel;
  principle: "Perceivable" | "Operable" | "Understandable" | "Robust";
  status: "pass" | "fail" | "review" | "not-applicable";
  violations: number;
}

/* ----------------------------------------------------- search visibility */

export interface IndexabilityRow {
  id: ID;
  url: string;
  indexable: boolean;
  reason: string;
  robots: string;
  canonical: string;
  inSitemap: boolean;
  statusCode: number;
  lastCrawledAt: ISODateString;
}

export interface CrawlStat {
  date: ISODateString;
  crawled: number;
  blocked: number;
  errors: number;
  avgResponseMs: number;
}

export interface BrokenLink {
  id: ID;
  sourceUrl: string;
  targetUrl: string;
  statusCode: number;
  anchor: string;
  internal: boolean;
  occurrences: number;
}

export interface InternalLinkNode {
  id: ID;
  url: string;
  depth: number;
  inbound: number;
  outbound: number;
  authority: number;
  orphan: boolean;
  cluster: string;
}

export interface VisibilityHealth {
  sitemapStatus: { present: boolean; urls: number; errors: number; lastFetchedAt: ISODateString; url: string };
  robotsStatus: { present: boolean; disallowAll: boolean; rules: number; sitemapDirective: boolean; url: string };
  canonicalHealth: { correct: number; missing: number; conflicting: number };
  redirectHealth: { chains: number; loops: number; permanent: number; temporary: number };
}

/* --------------------------------------------------- ai search readiness */

export interface AiReadinessSignal {
  id: ID;
  label: string;
  dimension:
    | "structured-content"
    | "entity-consistency"
    | "semantic-organization"
    | "schema-coverage"
    | "heading-clarity"
    | "knowledge-organization"
    | "content-clarity";
  score: number;
  weight: number;
  status: "strong" | "adequate" | "weak";
  observation: string;
  guidance: string;
}

export interface AiReadinessReport {
  overall: number;
  signals: AiReadinessSignal[];
  disclaimer: string;
  evaluatedPages: number;
  generatedAt: ISODateString;
}

/* ------------------------------------------------------------ competitor */

export interface Competitor {
  id: ID;
  name: string;
  domain: string;
  tracked: boolean;
  lastComparedAt?: ISODateString;
  scores: SeoScoreSet;
  keywordCoverage: number;
  contentDepth: number;
  schemaTypes: SchemaTypeName[];
  dataSource: "manual" | "connected-provider";
}

export interface CompetitorComparison {
  us: { domain: string; scores: SeoScoreSet; keywordCoverage: number; schemaTypes: SchemaTypeName[] };
  them: Competitor[];
  gaps: { label: string; category: SeoCategory; delta: number; recommendation: string }[];
  requiresBackend: boolean;
  integrationNote: string;
}

/* ------------------------------------------------------------ tasks */

export type TaskStatus = "backlog" | "todo" | "in-progress" | "in-review" | "done" | "blocked";

export interface OptimizationTask extends PlatformWorkItem {
  description: string;
  category: SeoCategory;
  issueIds: ID[];
  seoImpact: number;
  businessImpact: ImpactLevel;
  estimatedHours: number;
  difficulty: Difficulty;
  suggestedOwner: string;
  ownerName?: string;
  dueDate?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  history: TaskEvent[];
  labels: string[];
}

export interface TaskEvent {
  id: ID;
  at: ISODateString;
  actor: string;
  action: string;
  from?: string;
  to?: string;
  note?: string;
}

export interface TaskBoardColumn {
  status: TaskStatus;
  label: string;
  tasks: OptimizationTask[];
}

/* ----------------------------------------------------------- historical */

export interface TrendSeries {
  metric: "overall" | "technical" | "content" | "performance" | "accessibility" | "schema" | "aiReadiness" | "issues";
  points: TimeSeriesPoint[];
}

/* -------------------------------------------------------------- reports */

export type SeoReportKind =
  | "executive"
  | "technical"
  | "seo"
  | "performance"
  | "accessibility"
  | "content";

export interface SeoReport {
  id: ID;
  name: string;
  kind: SeoReportKind;
  auditId: ID;
  generatedAt: ISODateString;
  generatedBy: string;
  format: ExportFormat;
  sizeBytes: number;
  status: "queued" | "generating" | "ready" | "failed";
  sections: string[];
}

export interface ReportRequest {
  kind: SeoReportKind;
  auditId: ID;
  format: ExportFormat;
  sections?: string[];
  recipients?: string[];
}

/* ------------------------------------------------------------- settings */

export interface SeoSettings {
  auditPolicy: {
    defaultScope: SeoAudit["scope"];
    maxPages: number;
    schedule: "manual" | "daily" | "weekly" | "monthly";
    respectRobots: boolean;
    includeSubdomains: boolean;
    blockDeploymentOnCritical: boolean;
  };
  scoringRules: { category: SeoCategory; weight: number; failThreshold: number; warnThreshold: number }[];
  notificationRules: {
    id: ID;
    event: "audit-complete" | "score-drop" | "critical-issue" | "task-overdue";
    channel: "email" | "slack" | "webhook" | "in-app";
    target: string;
    enabled: boolean;
  }[];
  defaultReports: { kind: SeoReportKind; format: ExportFormat; enabled: boolean }[];
  taskTemplates: {
    id: ID;
    name: string;
    category: SeoCategory;
    difficulty: Difficulty;
    estimatedHours: number;
    checklist: string[];
  }[];
}

/* ====================================================== SERVICE CONTRACTS */

export interface SeoDashboardService {
  getOverview(range: "7d" | "30d" | "90d"): Promise<SeoOverview>;
  getScoreSet(auditId?: ID): Promise<SeoScoreSet>;
  getTrends(metrics: TrendSeries["metric"][], range: "7d" | "30d" | "90d"): Promise<TrendSeries[]>;
}

export interface SeoAuditService {
  list(params: QueryParams): Promise<Paginated<SeoAudit>>;
  getById(id: ID): Promise<SeoAudit>;
  create(draft: AuditDraft): Promise<SeoAudit>;
  run(id: ID): Promise<SeoAudit>;
  pause(id: ID): Promise<SeoAudit>;
  resume(id: ID): Promise<SeoAudit>;
  cancel(id: ID): Promise<SeoAudit>;
  save(id: ID, saved: boolean): Promise<SeoAudit>;
  remove(id: ID): Promise<void>;
  logs(id: ID): Promise<AuditLogLine[]>;
  compare(baselineId: ID, candidateId: ID): Promise<AuditComparison>;
  pages(id: ID, params: QueryParams): Promise<Paginated<AnalyzedPage>>;
}

export interface TechnicalSeoService {
  checks(auditId: ID): Promise<TechnicalCheck[]>;
  group(auditId: ID, group: TechnicalCheckGroup, params: QueryParams): Promise<Paginated<SeoIssue>>;
  redirectChains(auditId: ID): Promise<RedirectChain[]>;
  duplicates(auditId: ID): Promise<DuplicateGroup[]>;
}

export interface ContentIntelligenceService {
  list(auditId: ID, params: QueryParams): Promise<Paginated<ContentAnalysis>>;
  getByPage(pageId: ID): Promise<ContentAnalysis>;
  keywordIntents(auditId: ID): Promise<KeywordIntent[]>;
  duplicates(auditId: ID): Promise<DuplicateGroup[]>;
}

export interface AiSeoAdvisorService {
  list(params: QueryParams): Promise<Paginated<AdvisorSuggestion>>;
  generate(request: AdvisorRequest): Promise<AdvisorSuggestion[]>;
  accept(id: ID): Promise<AdvisorSuggestion>;
  reject(id: ID, reason?: string): Promise<AdvisorSuggestion>;
  explain(subjectId: ID): Promise<AiExplanation>;
}

export interface SchemaService {
  entities(params: QueryParams): Promise<Paginated<SchemaEntity>>;
  coverage(): Promise<SchemaCoverage[]>;
  getById(id: ID): Promise<SchemaEntity>;
  validate(json: Record<string, unknown>, type: SchemaTypeName): Promise<{ valid: boolean; errors: string[]; warnings: string[] }>;
  generate(type: SchemaTypeName, pageId: ID): Promise<SchemaEntity>;
}

export interface PerformanceService {
  vitals(auditId?: ID): Promise<WebVital[]>;
  resources(auditId?: ID): Promise<ResourceBreakdown[]>;
  renderBlocking(auditId?: ID): Promise<ResourceBreakdown[]>;
  media(params: QueryParams): Promise<Paginated<MediaAsset>>;
  timeline(auditId?: ID): Promise<TimeSeriesPoint[]>;
}

export interface AccessibilityService {
  violations(params: QueryParams): Promise<Paginated<AccessibilityViolation>>;
  matrix(): Promise<AccessibilityMatrixCell[]>;
  summary(): Promise<MetricCardModel[]>;
}

export interface SearchVisibilityService {
  indexability(params: QueryParams): Promise<Paginated<IndexabilityRow>>;
  crawlStats(range: "7d" | "30d" | "90d"): Promise<CrawlStat[]>;
  brokenLinks(params: QueryParams): Promise<Paginated<BrokenLink>>;
  internalLinks(params: QueryParams): Promise<Paginated<InternalLinkNode>>;
  health(): Promise<VisibilityHealth>;
  aiReadiness(): Promise<AiReadinessReport>;
}

export interface OptimizationTaskService {
  list(params: QueryParams): Promise<Paginated<OptimizationTask>>;
  board(): Promise<TaskBoardColumn[]>;
  getById(id: ID): Promise<OptimizationTask>;
  createFromIssue(issueId: ID, overrides?: Partial<OptimizationTask>): Promise<OptimizationTask>;
  update(id: ID, patch: Partial<OptimizationTask>): Promise<OptimizationTask>;
  setStatus(id: ID, status: TaskStatus, note?: string): Promise<OptimizationTask>;
  assign(id: ID, ownerId: ID, ownerName: string): Promise<OptimizationTask>;
  remove(id: ID): Promise<void>;
}

export interface SeoIssueService {
  list(params: QueryParams): Promise<Paginated<SeoIssue>>;
  getById(id: ID): Promise<SeoIssue>;
  setStatus(id: ID, status: IssueStatus, note?: string): Promise<SeoIssue>;
  assign(id: ID, assigneeId: ID, assigneeName: string): Promise<SeoIssue>;
  recheck(id: ID): Promise<RecheckResult>;
  compare(id: ID): Promise<BeforeAfter>;
  history(id: ID): Promise<IssueEvent[]>;
  bulkStatus(ids: ID[], status: IssueStatus): Promise<SeoIssue[]>;
}

export interface CompetitorService {
  list(params: QueryParams): Promise<Paginated<Competitor>>;
  add(input: { name: string; domain: string }): Promise<Competitor>;
  remove(id: ID): Promise<void>;
  track(id: ID, tracked: boolean): Promise<Competitor>;
  compare(ids: ID[]): Promise<CompetitorComparison>;
}

export interface SeoReportService {
  list(params: QueryParams): Promise<Paginated<SeoReport>>;
  generate(request: ReportRequest): Promise<SeoReport>;
  download(id: ID): Promise<Blob>;
  remove(id: ID): Promise<void>;
}

export interface SeoSettingsService {
  get(): Promise<SeoSettings>;
  update(patch: Partial<SeoSettings>): Promise<SeoSettings>;
}
