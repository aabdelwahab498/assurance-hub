/** SEO & Digital Experience Intelligence — domain models. */
import type { ExportFormat, ID, ISODateString, IssueStatus, MetricCardModel, Priority, Severity, TimeSeriesPoint } from "../common";
import type {
  AdvisorKind,
  AuditScope,
  AuditStatus,
  Difficulty,
  ImpactLevel,
  SchemaTypeName,
  SeoCategory,
  SeoReportKind,
  TaskStatus,
  VitalName,
  WcagLevel,
} from "./enums";

export interface PlatformFinding {
  id: ID;
  code: string;
  title: string;
  severity: Severity;
  status: IssueStatus;
  detectedAt: ISODateString;
  source: "seo";
}

export interface PlatformRecommendation {
  id: ID;
  title: string;
  rationale: string;
  difficulty: Difficulty;
  impact: ImpactLevel;
  aiGenerated: boolean;
}

export interface PlatformWorkItem {
  id: ID;
  title: string;
  priority: Priority;
  status: TaskStatus;
  progress: number;
  ownerId?: ID;
}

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

export interface RecheckResult { issueId: ID; status: IssueStatus; checkedAt: ISODateString; scoreDelta: number; message: string; }
export interface BeforeAfter {
  issueId: ID;
  before: { value: string; score: number; capturedAt: ISODateString };
  after: { value: string; score: number; capturedAt: ISODateString };
  improvements: string[];
}

export interface AnalyzedPage {
  id: ID; url: string; path: string; title: string; metaDescription: string; canonical: string; statusCode: number;
  indexable: boolean; robots: string; h1Count: number; wordCount: number; readability: number; depth: number;
  inboundLinks: number; outboundLinks: number; lastCrawledAt: ISODateString; scores: SeoScoreSet; issueCount: number;
}

export interface SeoScoreSet {
  overall: number; technical: number; content: number; performance: number; accessibility: number; schema: number; aiReadiness: number;
}

export interface SeoAudit {
  id: ID; name: string; targetUrl: string; environment: string; scope: AuditScope; status: AuditStatus; progress: number;
  pagesCrawled: number; pagesTotal: number; startedAt?: ISODateString; finishedAt?: ISODateString; durationMs?: number;
  createdAt: ISODateString; createdBy: string; saved: boolean; scores: SeoScoreSet; issueCounts: Record<Severity, number>; tags: string[];
}

export interface AuditDraft {
  name: string; targetUrl: string; environment: string; scope: AuditScope; maxPages: number; includeSubdomains: boolean;
  respectRobots: boolean; categories: SeoCategory[]; tags?: string[];
}

export interface AuditLogLine { at: ISODateString; level: "info" | "warn" | "error"; message: string; }

export interface AuditComparison {
  baseline: SeoAudit; candidate: SeoAudit; scoreDeltas: Record<keyof SeoScoreSet, number>;
  resolvedIssues: SeoIssue[]; newIssues: SeoIssue[]; unchangedCount: number;
}

export interface SeoOverview {
  metrics: MetricCardModel[]; seoTrend: TimeSeriesPoint[]; performanceTrend: TimeSeriesPoint[];
  issueDistribution: { category: SeoCategory; critical: number; high: number; medium: number; low: number }[];
  topOpportunities: SeoOpportunity[]; latestAudit: SeoAudit; scores: SeoScoreSet;
}

export interface SeoOpportunity { id: ID; title: string; category: SeoCategory; affectedPages: number; estimatedGain: number; difficulty: Difficulty; impact: ImpactLevel; }

export type TechnicalCheckGroup =
  | "titles" | "descriptions" | "canonical" | "robots" | "sitemap" | "status-codes" | "redirect-chains"
  | "duplicate-urls" | "url-structure" | "open-graph" | "twitter-cards" | "manifest" | "favicons";

export interface TechnicalCheck {
  id: ID; group: TechnicalCheckGroup; label: string; status: "pass" | "warn" | "fail" | "not-applicable";
  passed: number; failed: number; warned: number; coverage: number; detail: string; issueIds: ID[];
}

export interface RedirectChain { id: ID; source: string; hops: { url: string; statusCode: number }[]; finalUrl: string; finalStatus: number; loop: boolean; }
export interface DuplicateGroup {
  id: ID; signature: string; reason: "identical-title" | "identical-content" | "parameterized-url" | "identical-description";
  urls: string[]; canonicalTarget?: string;
}

export interface ContentAnalysis {
  pageId: ID; url: string; title: string; headingOutline: HeadingNode[];
  readability: { fleschKincaid: number; grade: string; avgSentenceLength: number; passiveVoicePct: number };
  wordCount: number; thin: boolean; duplicateOf?: string; freshnessDays: number; semanticCoverage: number;
  keywordIntents: KeywordIntent[]; internalLinks: { url: string; anchor: string }[]; contentScore: number;
}
export interface HeadingNode { level: 1 | 2 | 3 | 4 | 5 | 6; text: string; children: HeadingNode[]; issue?: string; }
export interface KeywordIntent {
  keyword: string; intent: "informational" | "navigational" | "commercial" | "transactional";
  coverage: number; volume: number; difficulty: number; ranking?: number;
}

export interface AdvisorSuggestion extends PlatformRecommendation {
  kind: AdvisorKind; pageId: ID; url: string; current: string; proposed: string; estimatedSeoGain: number;
  estimatedMinutes: number; confidence: number; status: "suggested" | "accepted" | "rejected" | "applied"; createdAt: ISODateString;
}
export interface AdvisorRequest { pageId: ID; kinds: AdvisorKind[]; tone?: "neutral" | "technical" | "marketing"; keywords?: string[]; }
export interface AiExplanation { subjectId: ID; summary: string; reasoning: string[]; references: { label: string; url: string }[]; generatedAt: ISODateString; }

export interface SchemaEntity {
  id: ID; type: SchemaTypeName; customName?: string; url: string; pageId: ID; valid: boolean; warnings: string[]; errors: string[];
  requiredCoverage: number; recommendedCoverage: number; json: Record<string, unknown>; detectedAt: ISODateString;
}
export interface SchemaCoverage { type: SchemaTypeName; detected: number; expected: number; valid: number; coverage: number; status: "complete" | "partial" | "missing"; }

export interface WebVital {
  name: VitalName; value: number; unit: "ms" | "score" | "s"; rating: "good" | "needs-improvement" | "poor";
  p75: number; budget: number; delta: number; trend: TimeSeriesPoint[];
}
export interface ResourceBreakdown {
  id: ID; kind: "javascript" | "css" | "image" | "font" | "html" | "other"; label: string; bytes: number; gzipBytes: number;
  requests: number; renderBlocking: boolean; budgetBytes: number;
}
export interface MediaAsset {
  id: ID; url: string; pageUrl: string; kind: "image" | "video" | "font"; format: string; bytes: number; optimizedBytes: number;
  width?: number; height?: number; lazyLoaded: boolean; responsive: boolean; hasWebp: boolean; hasAvif: boolean; altText?: string; compressionScore: number;
}

export interface AccessibilityViolation extends PlatformFinding {
  rule: string; wcagCriterion: string; level: WcagLevel; group: "aria" | "contrast" | "keyboard" | "alt-text" | "labels" | "headings" | "landmarks" | "focus-order";
  url: string; selector: string; help: string; helpUrl: string; nodes: number;
}
export interface AccessibilityMatrixCell {
  criterion: string; level: WcagLevel; principle: "Perceivable" | "Operable" | "Understandable" | "Robust";
  status: "pass" | "fail" | "review" | "not-applicable"; violations: number;
}

export interface IndexabilityRow {
  id: ID; url: string; indexable: boolean; reason: string; robots: string; canonical: string;
  inSitemap: boolean; statusCode: number; lastCrawledAt: ISODateString;
}
export interface CrawlStat { date: ISODateString; crawled: number; blocked: number; errors: number; avgResponseMs: number; }
export interface BrokenLink { id: ID; sourceUrl: string; targetUrl: string; statusCode: number; anchor: string; internal: boolean; occurrences: number; }
export interface InternalLinkNode { id: ID; url: string; depth: number; inbound: number; outbound: number; authority: number; orphan: boolean; cluster: string; }
export interface VisibilityHealth {
  sitemapStatus: { present: boolean; urls: number; errors: number; lastFetchedAt: ISODateString; url: string };
  robotsStatus: { present: boolean; disallowAll: boolean; rules: number; sitemapDirective: boolean; url: string };
  canonicalHealth: { correct: number; missing: number; conflicting: number };
  redirectHealth: { chains: number; loops: number; permanent: number; temporary: number };
}

export interface AiReadinessSignal {
  id: ID; label: string;
  dimension: "structured-content" | "entity-consistency" | "semantic-organization" | "schema-coverage" | "heading-clarity" | "knowledge-organization" | "content-clarity";
  score: number; weight: number; status: "strong" | "adequate" | "weak"; observation: string; guidance: string;
}
export interface AiReadinessReport { overall: number; signals: AiReadinessSignal[]; disclaimer: string; evaluatedPages: number; generatedAt: ISODateString; }

export interface Competitor {
  id: ID; name: string; domain: string; tracked: boolean; lastComparedAt?: ISODateString; scores: SeoScoreSet;
  keywordCoverage: number; contentDepth: number; schemaTypes: SchemaTypeName[]; dataSource: "manual" | "connected-provider";
}
export interface CompetitorComparison {
  us: { domain: string; scores: SeoScoreSet; keywordCoverage: number; schemaTypes: SchemaTypeName[] };
  them: Competitor[]; gaps: { label: string; category: SeoCategory; delta: number; recommendation: string }[];
  requiresBackend: boolean; integrationNote: string;
}

export interface OptimizationTask extends PlatformWorkItem {
  description: string; category: SeoCategory; issueIds: ID[]; seoImpact: number; businessImpact: ImpactLevel;
  estimatedHours: number; difficulty: Difficulty; suggestedOwner: string; ownerName?: string; dueDate?: ISODateString;
  createdAt: ISODateString; updatedAt: ISODateString; history: TaskEvent[]; labels: string[];
}
export interface TaskEvent { id: ID; at: ISODateString; actor: string; action: string; from?: string; to?: string; note?: string; }
export interface TaskBoardColumn { status: TaskStatus; label: string; tasks: OptimizationTask[]; }

export interface TrendSeries {
  metric: "overall" | "technical" | "content" | "performance" | "accessibility" | "schema" | "aiReadiness" | "issues";
  points: TimeSeriesPoint[];
}

export interface SeoReport {
  id: ID; name: string; kind: SeoReportKind; auditId: ID; generatedAt: ISODateString; generatedBy: string;
  format: ExportFormat; sizeBytes: number; status: "queued" | "generating" | "ready" | "failed"; sections: string[];
}
export interface ReportRequest { kind: SeoReportKind; auditId: ID; format: ExportFormat; sections?: string[]; recipients?: string[]; }

export interface SeoSettings {
  auditPolicy: {
    defaultScope: AuditScope; maxPages: number; schedule: "manual" | "daily" | "weekly" | "monthly";
    respectRobots: boolean; includeSubdomains: boolean; blockDeploymentOnCritical: boolean;
  };
  scoringRules: { category: SeoCategory; weight: number; failThreshold: number; warnThreshold: number }[];
  notificationRules: {
    id: ID; event: "audit-complete" | "score-drop" | "critical-issue" | "task-overdue";
    channel: "email" | "slack" | "webhook" | "in-app"; target: string; enabled: boolean;
  }[];
  defaultReports: { kind: SeoReportKind; format: ExportFormat; enabled: boolean }[];
  taskTemplates: { id: ID; name: string; category: SeoCategory; difficulty: Difficulty; estimatedHours: number; checklist: string[] }[];
}
