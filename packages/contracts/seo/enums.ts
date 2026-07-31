/** SEO & Digital Experience Intelligence module — domain-specific enums. */

export const SeoCategory = {
  Technical: "technical",
  Content: "content",
  Performance: "performance",
  Accessibility: "accessibility",
  Schema: "schema",
  Indexability: "indexability",
  Crawlability: "crawlability",
  Linking: "linking",
  Media: "media",
  AiReadiness: "ai-readiness",
  Visibility: "visibility",
} as const;
export type SeoCategory = (typeof SeoCategory)[keyof typeof SeoCategory];
export const seoCategories: SeoCategory[] = Object.values(SeoCategory);

export const Difficulty = {
  Trivial: "trivial",
  Easy: "easy",
  Moderate: "moderate",
  Hard: "hard",
} as const;
export type Difficulty = (typeof Difficulty)[keyof typeof Difficulty];

export const ImpactLevel = {
  Critical: "critical",
  High: "high",
  Medium: "medium",
  Low: "low",
} as const;
export type ImpactLevel = (typeof ImpactLevel)[keyof typeof ImpactLevel];

export const AuditStatus = {
  Draft: "draft",
  Queued: "queued",
  Running: "running",
  Paused: "paused",
  Completed: "completed",
  Failed: "failed",
  Cancelled: "cancelled",
} as const;
export type AuditStatus = (typeof AuditStatus)[keyof typeof AuditStatus];

export const AuditScope = {
  FullSite: "full-site",
  Section: "section",
  SinglePage: "single-page",
  Sitemap: "sitemap",
} as const;
export type AuditScope = (typeof AuditScope)[keyof typeof AuditScope];

export const TaskStatus = {
  Backlog: "backlog",
  Todo: "todo",
  InProgress: "in-progress",
  InReview: "in-review",
  Done: "done",
  Blocked: "blocked",
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const AdvisorKind = {
  Title: "title",
  MetaDescription: "meta-description",
  Headings: "headings",
  Faq: "faq",
  StructuredData: "structured-data",
  Content: "content",
} as const;
export type AdvisorKind = (typeof AdvisorKind)[keyof typeof AdvisorKind];

export const SchemaTypeName = {
  Organization: "Organization",
  LocalBusiness: "LocalBusiness",
  Product: "Product",
  Article: "Article",
  FaqPage: "FAQPage",
  BreadcrumbList: "BreadcrumbList",
  Review: "Review",
  VideoObject: "VideoObject",
  Event: "Event",
  JobPosting: "JobPosting",
  Custom: "Custom",
} as const;
export type SchemaTypeName = (typeof SchemaTypeName)[keyof typeof SchemaTypeName];

export const WcagLevel = { A: "A", AA: "AA", AAA: "AAA" } as const;
export type WcagLevel = (typeof WcagLevel)[keyof typeof WcagLevel];

export const VitalName = {
  Lcp: "LCP",
  Cls: "CLS",
  Inp: "INP",
  Ttfb: "TTFB",
  Fcp: "FCP",
  SpeedIndex: "SpeedIndex",
} as const;
export type VitalName = (typeof VitalName)[keyof typeof VitalName];

export const SeoReportKind = {
  Executive: "executive",
  Technical: "technical",
  Seo: "seo",
  Performance: "performance",
  Accessibility: "accessibility",
  Content: "content",
} as const;
export type SeoReportKind = (typeof SeoReportKind)[keyof typeof SeoReportKind];
