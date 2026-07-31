/**
 * Deterministic SEO & Digital Experience reference dataset.
 * Pure data generation — no business logic. Replaceable by API responses.
 */
import { IssueStatus, Priority, Severity } from "@/shared/enums";
import type { TimeSeriesPoint } from "@/shared/types";
import type {
  AccessibilityMatrixCell,
  AccessibilityViolation,
  AdvisorSuggestion,
  AiReadinessReport,
  AnalyzedPage,
  AuditLogLine,
  BrokenLink,
  Competitor,
  ContentAnalysis,
  CrawlStat,
  Difficulty,
  DuplicateGroup,
  HeadingNode,
  ImpactLevel,
  IndexabilityRow,
  InternalLinkNode,
  IssueEvent,
  KeywordIntent,
  MediaAsset,
  OptimizationTask,
  RedirectChain,
  ResourceBreakdown,
  SchemaEntity,
  SchemaTypeName,
  SeoAudit,
  SeoCategory,
  SeoIssue,
  SeoOpportunity,
  SeoReport,
  SeoScoreSet,
  SeoSettings,
  TaskStatus,
  TechnicalCheck,
  TechnicalCheckGroup,
  VisibilityHealth,
  WebVital,
} from "./types";

export const NOW = Date.UTC(2026, 6, 31, 9, 0, 0);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry(31072026);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hours = 0) => new Date(NOW - daysAgo * 86400000 - hours * 3600000).toISOString();

export const DOMAIN = "https://contoso-digital.com";

const paths = [
  "/",
  "/pricing",
  "/products/checkout-api",
  "/products/ledger",
  "/solutions/retail",
  "/solutions/banking",
  "/customers",
  "/customers/northwind",
  "/blog",
  "/blog/api-security-checklist",
  "/blog/core-web-vitals-2026",
  "/blog/schema-markup-guide",
  "/docs",
  "/docs/getting-started",
  "/docs/authentication",
  "/docs/webhooks",
  "/about",
  "/careers",
  "/careers/senior-engineer",
  "/contact",
  "/legal/privacy",
  "/legal/terms",
  "/support",
  "/status",
];

const owners = ["Dana Whitfield", "Marcus Feld", "Priya Raman", "Ana Sørensen", "Tomás Vidal", "Lena Kovač"];
const difficulties: Difficulty[] = ["trivial", "easy", "moderate", "hard"];
const impacts: ImpactLevel[] = ["critical", "high", "medium", "low"];
const severities: Severity[] = [Severity.Critical, Severity.High, Severity.Medium, Severity.Low, Severity.Info];

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

function scoreSet(base: number): SeoScoreSet {
  return {
    overall: clamp(base),
    technical: clamp(base + int(-8, 8)),
    content: clamp(base + int(-10, 6)),
    performance: clamp(base + int(-14, 4)),
    accessibility: clamp(base + int(-6, 10)),
    schema: clamp(base + int(-18, 6)),
    aiReadiness: clamp(base + int(-12, 8)),
  };
}

/* ---------------------------------------------------------------- pages */

export const pages: AnalyzedPage[] = paths.map((path, i) => {
  const base = 62 + int(0, 30);
  return {
    id: `page-${String(i + 1).padStart(3, "0")}`,
    url: `${DOMAIN}${path}`,
    path,
    title:
      path === "/"
        ? "Contoso Digital — Enterprise Commerce Infrastructure"
        : `${path.split("/").filter(Boolean).slice(-1)[0]?.replace(/-/g, " ") ?? "Home"} | Contoso Digital`,
    metaDescription:
      i % 7 === 0
        ? ""
        : "Contoso Digital builds enterprise-grade commerce, ledger and identity infrastructure for regulated teams.",
    canonical: `${DOMAIN}${path}`,
    statusCode: i % 11 === 0 ? 301 : i % 17 === 0 ? 404 : 200,
    indexable: i % 9 !== 0,
    robots: i % 9 === 0 ? "noindex, follow" : "index, follow",
    h1Count: i % 8 === 0 ? 2 : 1,
    wordCount: int(120, 2400),
    readability: int(38, 78),
    depth: path === "/" ? 0 : path.split("/").filter(Boolean).length,
    inboundLinks: int(0, 68),
    outboundLinks: int(3, 42),
    lastCrawledAt: iso(int(0, 4), int(0, 23)),
    scores: scoreSet(base),
    issueCount: int(0, 14),
  };
});

/* --------------------------------------------------------------- audits */

const auditNames = [
  "Production full-site audit",
  "Release candidate 2026.7 pre-flight",
  "Docs section deep crawl",
  "Marketing site weekly",
  "Blog content refresh audit",
  "Staging regression audit",
  "Core Web Vitals focus run",
  "Accessibility conformance sweep",
];

export const audits: SeoAudit[] = auditNames.map((name, i) => {
  const status: SeoAudit["status"] =
    i === 0 ? "completed" : i === 1 ? "running" : i === 2 ? "paused" : i === 7 ? "failed" : "completed";
  const pagesTotal = int(40, 480);
  const progress = status === "completed" ? 100 : status === "running" ? int(28, 82) : status === "paused" ? int(15, 60) : int(40, 90);
  return {
    id: `audit-${String(i + 1).padStart(3, "0")}`,
    name,
    targetUrl: DOMAIN,
    environment: i % 3 === 0 ? "production" : i % 3 === 1 ? "staging" : "preview",
    scope: (["full-site", "section", "sitemap", "single-page"] as const)[i % 4],
    status,
    progress,
    pagesCrawled: Math.round((pagesTotal * progress) / 100),
    pagesTotal,
    startedAt: iso(i * 3 + 1, 2),
    finishedAt: status === "completed" ? iso(i * 3 + 1, 1) : undefined,
    durationMs: status === "completed" ? int(120000, 2400000) : undefined,
    createdAt: iso(i * 3 + 2),
    createdBy: pick(owners),
    saved: i < 3,
    scores: scoreSet(70 + int(-8, 16)),
    issueCounts: {
      critical: int(0, 6),
      high: int(3, 18),
      medium: int(8, 40),
      low: int(10, 60),
      info: int(4, 30),
    },
    tags: i % 2 === 0 ? ["production", "weekly"] : ["release-gate"],
  };
});

export const activeAudit = audits[0];

export const auditLogs: Record<string, AuditLogLine[]> = Object.fromEntries(
  audits.map((a) => [
    a.id,
    Array.from({ length: 24 }, (_, i) => ({
      at: iso(0, 24 - i),
      level: (i % 9 === 0 ? "warn" : i % 17 === 0 ? "error" : "info") as AuditLogLine["level"],
      message:
        i % 9 === 0
          ? `Slow response (${int(1200, 4800)}ms) on ${pick(paths)}`
          : i % 17 === 0
            ? `Failed to fetch ${DOMAIN}${pick(paths)} — 502 Bad Gateway`
            : `Crawled ${DOMAIN}${pick(paths)} · ${int(120, 900)}ms · 200`,
    })),
  ]),
);

/* --------------------------------------------------------------- issues */

interface IssueTemplate {
  code: string;
  title: string;
  category: SeoCategory;
  severity: Severity;
  description: string;
  recommendation: string;
  group?: TechnicalCheckGroup;
  wcagRef?: string;
}

const issueTemplates: IssueTemplate[] = [
  { code: "SEO-T-001", title: "Missing meta description", category: "technical", severity: Severity.High, description: "The page does not declare a meta description, so search engines synthesise snippets.", recommendation: "Add a 140–160 character description containing the primary keyword.", group: "descriptions" },
  { code: "SEO-T-002", title: "Title tag exceeds 60 characters", category: "technical", severity: Severity.Medium, description: "Long titles are truncated in the SERP.", recommendation: "Shorten the title to under 60 characters, keyword first.", group: "titles" },
  { code: "SEO-T-003", title: "Duplicate title across pages", category: "technical", severity: Severity.High, description: "Multiple URLs share an identical <title>.", recommendation: "Give each page a unique, intent-specific title.", group: "titles" },
  { code: "SEO-T-004", title: "Canonical points to a redirect", category: "technical", severity: Severity.High, description: "The canonical URL resolves through a 301 chain.", recommendation: "Point rel=canonical at the final 200 URL.", group: "canonical" },
  { code: "SEO-T-005", title: "Redirect chain longer than 2 hops", category: "technical", severity: Severity.Medium, description: "Crawl budget is wasted on multi-hop redirects.", recommendation: "Collapse the chain to a single 301.", group: "redirect-chains" },
  { code: "SEO-T-006", title: "URL not present in sitemap.xml", category: "indexability", severity: Severity.Medium, description: "An indexable URL is missing from the XML sitemap.", recommendation: "Add the URL to sitemap.xml and resubmit.", group: "sitemap" },
  { code: "SEO-T-007", title: "Open Graph image missing", category: "technical", severity: Severity.Medium, description: "Shared links render without a preview image.", recommendation: "Add an absolute og:image URL (1200×630).", group: "open-graph" },
  { code: "SEO-T-008", title: "Twitter card metadata incomplete", category: "technical", severity: Severity.Low, description: "twitter:card is declared without a title or description.", recommendation: "Add twitter:title, twitter:description and twitter:image.", group: "twitter-cards" },
  { code: "SEO-T-009", title: "Web app manifest not linked", category: "technical", severity: Severity.Low, description: "No manifest link found in the document head.", recommendation: "Link a manifest.webmanifest with name, icons and theme colour.", group: "manifest" },
  { code: "SEO-T-010", title: "Favicon returns 404", category: "technical", severity: Severity.Low, description: "The declared favicon path is not reachable.", recommendation: "Publish the icon and update the link tag.", group: "favicons" },
  { code: "SEO-T-011", title: "Non-descriptive URL structure", category: "technical", severity: Severity.Low, description: "URL contains opaque identifiers instead of readable slugs.", recommendation: "Use lowercase, hyphenated, keyword-bearing slugs.", group: "url-structure" },
  { code: "SEO-T-012", title: "Soft 404 detected", category: "crawlability", severity: Severity.High, description: "Page returns 200 with empty-state content.", recommendation: "Return a genuine 404 status for missing resources.", group: "status-codes" },
  { code: "SEO-C-001", title: "Thin content (under 300 words)", category: "content", severity: Severity.Medium, description: "The page has insufficient content depth to rank.", recommendation: "Expand with original, intent-matching content." },
  { code: "SEO-C-002", title: "Multiple H1 elements", category: "content", severity: Severity.Medium, description: "Two or more H1s dilute the document outline.", recommendation: "Keep exactly one H1 per page." },
  { code: "SEO-C-003", title: "Heading levels skipped", category: "content", severity: Severity.Low, description: "The outline jumps from H2 to H4.", recommendation: "Use sequential heading levels." },
  { code: "SEO-C-004", title: "Duplicate content block", category: "content", severity: Severity.High, description: "More than 70% of the body is duplicated elsewhere.", recommendation: "Consolidate or canonicalise the duplicate." },
  { code: "SEO-C-005", title: "Content stale for over 18 months", category: "content", severity: Severity.Low, description: "Freshness signals have decayed.", recommendation: "Refresh statistics, examples and publish date." },
  { code: "SEO-C-006", title: "Low semantic coverage for target intent", category: "content", severity: Severity.Medium, description: "Key entities for the target query are absent.", recommendation: "Cover the missing entities and related sub-topics." },
  { code: "SEO-P-001", title: "Largest Contentful Paint above budget", category: "performance", severity: Severity.Critical, description: "LCP is 4.1s against a 2.5s budget.", recommendation: "Preload the hero image and inline critical CSS." },
  { code: "SEO-P-002", title: "Render-blocking stylesheet", category: "performance", severity: Severity.High, description: "A 118KB stylesheet blocks first paint.", recommendation: "Split critical CSS and defer the remainder." },
  { code: "SEO-P-003", title: "Unused JavaScript payload", category: "performance", severity: Severity.High, description: "412KB of JavaScript is never executed on this route.", recommendation: "Route-level code splitting and tree shaking." },
  { code: "SEO-P-004", title: "Cumulative Layout Shift regression", category: "performance", severity: Severity.High, description: "CLS is 0.21 after a late-loading banner.", recommendation: "Reserve space with width/height or aspect-ratio." },
  { code: "SEO-M-001", title: "Image served without modern format", category: "media", severity: Severity.Medium, description: "PNG served where AVIF/WebP would save 68%.", recommendation: "Serve AVIF with WebP fallback." },
  { code: "SEO-M-002", title: "Image missing alt text", category: "media", severity: Severity.High, description: "Informative image has no alternative text.", recommendation: "Add concise, descriptive alt text.", wcagRef: "1.1.1" },
  { code: "SEO-M-003", title: "Offscreen image not lazy loaded", category: "media", severity: Severity.Low, description: "Below-the-fold image loads eagerly.", recommendation: "Add loading=\"lazy\" and fetchpriority=\"low\"." },
  { code: "SEO-A-001", title: "Insufficient colour contrast", category: "accessibility", severity: Severity.High, description: "Contrast ratio 3.1:1 against a 4.5:1 requirement.", recommendation: "Increase foreground/background contrast.", wcagRef: "1.4.3" },
  { code: "SEO-A-002", title: "Form control without label", category: "accessibility", severity: Severity.Critical, description: "Input has neither a label nor an accessible name.", recommendation: "Associate a <label for> or aria-label.", wcagRef: "3.3.2" },
  { code: "SEO-A-003", title: "Focus order does not follow visual order", category: "accessibility", severity: Severity.Medium, description: "Tab sequence jumps across the layout.", recommendation: "Fix DOM order or remove positive tabindex.", wcagRef: "2.4.3" },
  { code: "SEO-A-004", title: "Missing landmark regions", category: "accessibility", severity: Severity.Low, description: "No main landmark is exposed to assistive tech.", recommendation: "Wrap primary content in <main>.", wcagRef: "1.3.1" },
  { code: "SEO-S-001", title: "Organization schema missing", category: "schema", severity: Severity.High, description: "No Organization JSON-LD found sitewide.", recommendation: "Publish Organization schema in the root layout." },
  { code: "SEO-S-002", title: "Article schema missing author", category: "schema", severity: Severity.Medium, description: "Required author property absent.", recommendation: "Add author with a Person or Organization node." },
  { code: "SEO-S-003", title: "BreadcrumbList not implemented", category: "schema", severity: Severity.Low, description: "Deep pages lack breadcrumb structured data.", recommendation: "Emit BreadcrumbList on nested routes." },
  { code: "SEO-I-001", title: "Page blocked by robots.txt", category: "crawlability", severity: Severity.Critical, description: "An important URL is disallowed for all crawlers.", recommendation: "Remove the disallow rule for this path." },
  { code: "SEO-I-002", title: "Noindex on a revenue page", category: "indexability", severity: Severity.Critical, description: "robots meta declares noindex on a conversion page.", recommendation: "Remove the noindex directive." },
  { code: "SEO-L-001", title: "Orphan page — no internal links", category: "linking", severity: Severity.Medium, description: "No internal link points to this URL.", recommendation: "Link from a relevant hub or navigation." },
  { code: "SEO-L-002", title: "Broken internal link", category: "linking", severity: Severity.High, description: "Internal link resolves to 404.", recommendation: "Repoint or remove the link." },
  { code: "SEO-AI-001", title: "Entity naming inconsistent across pages", category: "ai-readiness", severity: Severity.Medium, description: "The product is referenced by three different names.", recommendation: "Standardise entity naming and reinforce with schema." },
  { code: "SEO-AI-002", title: "Answer-style summaries missing", category: "ai-readiness", severity: Severity.Low, description: "Long-form pages open without a concise summary.", recommendation: "Add a 2–3 sentence summary under each H1." },
];

const issueStatuses = [IssueStatus.Open, IssueStatus.Open, IssueStatus.Triaged, IssueStatus.InProgress, IssueStatus.Resolved, IssueStatus.Closed];

export const issues: SeoIssue[] = Array.from({ length: 168 }, (_, i) => {
  const tpl = issueTemplates[i % issueTemplates.length];
  const page = pages[i % pages.length];
  const status = issueStatuses[i % issueStatuses.length];
  const audit = audits[i % 3];
  return {
    id: `seo-issue-${String(i + 1).padStart(4, "0")}`,
    code: tpl.code,
    title: tpl.title,
    description: tpl.description,
    category: tpl.category,
    severity: tpl.severity,
    status,
    source: "seo" as const,
    detectedAt: iso(int(0, 26), int(0, 23)),
    url: page.url,
    pageId: page.id,
    element: tpl.category === "accessibility" || tpl.category === "media" ? `main > section:nth-child(${int(1, 6)}) ${pick(["img", "button", "input", "a"])}` : undefined,
    evidence:
      tpl.category === "technical"
        ? `<title>${page.title}</title>`
        : tpl.category === "performance"
          ? `LCP element: <img src="/assets/hero-${int(1, 9)}.png"> · ${int(2600, 5200)}ms`
          : undefined,
    recommendation: tpl.recommendation,
    seoImpact: clamp(30 + int(0, 65)),
    effortHours: Number((0.5 + rnd() * 7).toFixed(1)),
    difficulty: difficulties[i % difficulties.length],
    auditId: audit.id,
    assigneeId: i % 4 === 0 ? `user-${(i % 6) + 1}` : undefined,
    taskId: i % 5 === 0 ? `seo-task-${String((i % 24) + 1).padStart(3, "0")}` : undefined,
    wcagRef: tpl.wcagRef,
    docsUrl: "https://developers.google.com/search/docs",
    occurrences: int(1, 42),
    firstSeenAt: iso(int(26, 120)),
    lastCheckedAt: iso(int(0, 3), int(0, 20)),
    before: i % 6 === 0 ? "Contoso" : undefined,
    after: i % 6 === 0 ? "Contoso Digital — Enterprise Commerce Infrastructure" : undefined,
  };
});

export const issueEvents: Record<string, IssueEvent[]> = Object.fromEntries(
  issues.slice(0, 60).map((issue) => [
    issue.id,
    [
      { id: `${issue.id}-e1`, issueId: issue.id, at: issue.firstSeenAt, actor: "SEO crawler", action: "detected" as const, note: `Detected during ${audits[0].name}` },
      { id: `${issue.id}-e2`, issueId: issue.id, at: iso(int(4, 12)), actor: pick(owners), action: "assigned" as const, note: "Assigned to the web platform squad" },
      { id: `${issue.id}-e3`, issueId: issue.id, at: iso(int(1, 3)), actor: pick(owners), action: "in-progress" as const, note: "Fix branch opened" },
    ],
  ]),
);

/* ------------------------------------------------------- technical seo */

const technicalLabels: Record<TechnicalCheckGroup, string> = {
  titles: "Title tags",
  descriptions: "Meta descriptions",
  canonical: "Canonical tags",
  robots: "Robots directives",
  sitemap: "XML sitemap",
  "status-codes": "HTTP status codes",
  "redirect-chains": "Redirect chains",
  "duplicate-urls": "Duplicate URLs",
  "url-structure": "URL structure",
  "open-graph": "Open Graph",
  "twitter-cards": "Twitter cards",
  manifest: "Web app manifest",
  favicons: "Favicons",
};

export const technicalChecks: TechnicalCheck[] = (Object.keys(technicalLabels) as TechnicalCheckGroup[]).map((group, i) => {
  const failed = int(0, 9);
  const warned = int(0, 12);
  const passed = pages.length - failed - warned > 0 ? pages.length - failed - warned : 2;
  return {
    id: `tech-${group}`,
    group,
    label: technicalLabels[group],
    status: failed > 4 ? "fail" : failed > 0 || warned > 6 ? "warn" : "pass",
    passed,
    failed,
    warned,
    coverage: clamp((passed / pages.length) * 100),
    detail:
      failed > 0
        ? `${failed} page${failed > 1 ? "s" : ""} fail this check across the crawled surface.`
        : `All ${pages.length} crawled pages satisfy this check.`,
    issueIds: issues.filter((x) => issueTemplates.find((t) => t.code === x.code)?.group === group).slice(0, 6).map((x) => x.id),
  };
});

export const redirectChains: RedirectChain[] = Array.from({ length: 9 }, (_, i) => {
  const hopCount = int(1, 4);
  const hops = Array.from({ length: hopCount }, (_, h) => ({
    url: `${DOMAIN}${pick(paths)}${h ? `?v=${h}` : ""}`,
    statusCode: h === hopCount - 1 ? 200 : pick([301, 302, 307]),
  }));
  return {
    id: `redirect-${i + 1}`,
    source: `${DOMAIN}/legacy${pick(paths)}`,
    hops,
    finalUrl: hops[hops.length - 1].url,
    finalStatus: hops[hops.length - 1].statusCode,
    loop: i === 4,
  };
});

export const duplicateGroups: DuplicateGroup[] = Array.from({ length: 7 }, (_, i) => ({
  id: `dup-${i + 1}`,
  signature: `sig-${(rnd() * 1e9).toFixed(0)}`,
  reason: (["identical-title", "identical-content", "parameterized-url", "identical-description"] as const)[i % 4],
  urls: [`${DOMAIN}${paths[i % paths.length]}`, `${DOMAIN}${paths[(i + 3) % paths.length]}`, `${DOMAIN}${paths[(i + 7) % paths.length]}?utm_source=news`],
  canonicalTarget: `${DOMAIN}${paths[i % paths.length]}`,
}));

/* -------------------------------------------------- content intelligence */

function outline(title: string): HeadingNode[] {
  return [
    {
      level: 1,
      text: title,
      children: Array.from({ length: int(2, 4) }, (_, i) => ({
        level: 2 as const,
        text: pick(["Why it matters", "How it works", "Implementation guide", "Pricing and packaging", "Security model", "Frequently asked questions"]),
        children: Array.from({ length: int(0, 3) }, () => ({
          level: 3 as const,
          text: pick(["Prerequisites", "Configuration", "Rollout checklist", "Common pitfalls", "Reference"]),
          children: [],
        })),
        issue: i === 2 ? "Heading level skipped (H2 → H4)" : undefined,
      })),
    },
  ];
}

const keywords = [
  "enterprise checkout api",
  "pci compliant payments",
  "double entry ledger",
  "core web vitals audit",
  "schema markup guide",
  "api security checklist",
  "headless commerce platform",
  "webhook retry strategy",
  "sso for b2b saas",
  "payment orchestration",
];

export const keywordIntents: KeywordIntent[] = keywords.map((keyword, i) => ({
  keyword,
  intent: (["informational", "commercial", "transactional", "navigational"] as const)[i % 4],
  coverage: clamp(30 + int(0, 68)),
  volume: int(140, 9400),
  difficulty: int(12, 84),
  ranking: i % 3 === 0 ? int(3, 48) : undefined,
}));

export const contentAnalyses: ContentAnalysis[] = pages.map((page, i) => ({
  pageId: page.id,
  url: page.url,
  title: page.title,
  headingOutline: outline(page.title),
  readability: {
    fleschKincaid: page.readability,
    grade: page.readability > 65 ? "Grade 8 — easy" : page.readability > 50 ? "Grade 11 — standard" : "Grade 14 — difficult",
    avgSentenceLength: int(12, 31),
    passiveVoicePct: int(2, 28),
  },
  wordCount: page.wordCount,
  thin: page.wordCount < 300,
  duplicateOf: i % 9 === 0 ? `${DOMAIN}${paths[(i + 4) % paths.length]}` : undefined,
  freshnessDays: int(3, 720),
  semanticCoverage: clamp(40 + int(0, 55)),
  keywordIntents: keywordIntents.slice(i % 4, (i % 4) + 3),
  internalLinks: Array.from({ length: int(2, 7) }, () => ({
    url: `${DOMAIN}${pick(paths)}`,
    anchor: pick(["learn more", "checkout API", "pricing", "security overview", "read the guide"]),
  })),
  contentScore: page.scores.content,
}));

/* -------------------------------------------------------- ai advisor */

const advisorKinds = ["title", "meta-description", "headings", "faq", "structured-data", "content"] as const;

export const advisorSuggestions: AdvisorSuggestion[] = Array.from({ length: 42 }, (_, i) => {
  const page = pages[i % pages.length];
  const kind = advisorKinds[i % advisorKinds.length];
  return {
    id: `advice-${String(i + 1).padStart(3, "0")}`,
    kind,
    pageId: page.id,
    url: page.url,
    title:
      kind === "title"
        ? "Rewrite the title around primary intent"
        : kind === "meta-description"
          ? "Generate a benefit-led meta description"
          : kind === "headings"
            ? "Restructure the heading outline"
            : kind === "faq"
              ? "Add an FAQ block answering top queries"
              : kind === "structured-data"
                ? "Emit missing structured data"
                : "Expand thin section with entity coverage",
    rationale:
      "The current markup under-serves the dominant query intent for this URL and omits entities that competing results cover.",
    difficulty: difficulties[i % difficulties.length],
    impact: impacts[i % impacts.length],
    aiGenerated: true,
    current: kind === "title" ? page.title : kind === "meta-description" ? page.metaDescription || "(none)" : "Current structure",
    proposed:
      kind === "title"
        ? `${page.path === "/" ? "Enterprise Commerce Infrastructure" : page.path.split("/").filter(Boolean).slice(-1)[0]?.replace(/-/g, " ")} — Contoso Digital`
        : kind === "meta-description"
          ? "Ship PCI-compliant checkout in weeks, not quarters. Contoso Digital powers ledger-accurate payments for regulated enterprises."
          : kind === "faq"
            ? "Q: Is the checkout API PCI DSS 4.0 compliant? A: Yes — Contoso Digital is certified as a Level 1 service provider."
            : "Proposed improvement generated from crawl evidence.",
    estimatedSeoGain: int(2, 14),
    estimatedMinutes: int(10, 240),
    confidence: clamp(62 + int(0, 34)),
    status: (["suggested", "suggested", "accepted", "applied", "rejected"] as const)[i % 5],
    createdAt: iso(int(0, 12), int(0, 20)),
  };
});

/* --------------------------------------------------------- schema */

const schemaTypes: SchemaTypeName[] = [
  "Organization",
  "LocalBusiness",
  "Product",
  "Article",
  "FAQPage",
  "BreadcrumbList",
  "Review",
  "VideoObject",
  "Event",
  "JobPosting",
  "Custom",
];

export const schemaEntities: SchemaEntity[] = Array.from({ length: 34 }, (_, i) => {
  const type = schemaTypes[i % schemaTypes.length];
  const page = pages[(i * 3) % pages.length];
  const valid = i % 5 !== 0;
  return {
    id: `schema-${String(i + 1).padStart(3, "0")}`,
    type,
    customName: type === "Custom" ? "SoftwareApplication" : undefined,
    url: page.url,
    pageId: page.id,
    valid,
    warnings: valid ? (i % 3 === 0 ? ["Recommended property 'image' is missing"] : []) : ["Recommended property 'sameAs' is missing"],
    errors: valid ? [] : ["Required property 'author' is missing"],
    requiredCoverage: clamp(valid ? 100 : int(45, 85)),
    recommendedCoverage: clamp(int(35, 96)),
    json: {
      "@context": "https://schema.org",
      "@type": type === "Custom" ? "SoftwareApplication" : type,
      name: "Contoso Digital",
      url: page.url,
      ...(type === "Article" ? { headline: page.title, datePublished: iso(int(10, 200)) } : {}),
      ...(type === "FAQPage" ? { mainEntity: [{ "@type": "Question", name: "Is the API PCI compliant?" }] } : {}),
    },
    detectedAt: iso(int(0, 6)),
  };
});

/* ---------------------------------------------------------- performance */

function trend(base: number, spread: number, key: string): TimeSeriesPoint[] {
  return Array.from({ length: 30 }, (_, i) => ({
    date: iso(29 - i),
    [key]: Number((base + Math.sin(i / 3) * spread + int(-2, 2)).toFixed(2)),
  }));
}

export const vitals: WebVital[] = [
  { name: "LCP", value: 3120, unit: "ms", rating: "needs-improvement", p75: 3560, budget: 2500, delta: -180, trend: trend(3.2, 0.5, "LCP") },
  { name: "CLS", value: 0.14, unit: "score", rating: "needs-improvement", p75: 0.18, budget: 0.1, delta: 0.02, trend: trend(0.14, 0.04, "CLS") },
  { name: "INP", value: 186, unit: "ms", rating: "good", p75: 212, budget: 200, delta: -24, trend: trend(190, 25, "INP") },
  { name: "TTFB", value: 640, unit: "ms", rating: "needs-improvement", p75: 810, budget: 600, delta: 45, trend: trend(660, 80, "TTFB") },
  { name: "FCP", value: 1480, unit: "ms", rating: "good", p75: 1720, budget: 1800, delta: -110, trend: trend(1500, 180, "FCP") },
  { name: "SpeedIndex", value: 2960, unit: "ms", rating: "needs-improvement", p75: 3380, budget: 3000, delta: -60, trend: trend(3000, 300, "SpeedIndex") },
];

export const resources: ResourceBreakdown[] = [
  { id: "res-js", kind: "javascript", label: "JavaScript bundles", bytes: 986_000, gzipBytes: 284_000, requests: 18, renderBlocking: true, budgetBytes: 700_000 },
  { id: "res-css", kind: "css", label: "Stylesheets", bytes: 214_000, gzipBytes: 38_000, requests: 5, renderBlocking: true, budgetBytes: 150_000 },
  { id: "res-img", kind: "image", label: "Images", bytes: 2_480_000, gzipBytes: 2_400_000, requests: 42, renderBlocking: false, budgetBytes: 1_800_000 },
  { id: "res-font", kind: "font", label: "Fonts", bytes: 312_000, gzipBytes: 268_000, requests: 6, renderBlocking: true, budgetBytes: 250_000 },
  { id: "res-html", kind: "html", label: "Document", bytes: 74_000, gzipBytes: 18_000, requests: 1, renderBlocking: false, budgetBytes: 100_000 },
  { id: "res-other", kind: "other", label: "Third-party tags", bytes: 428_000, gzipBytes: 142_000, requests: 11, renderBlocking: false, budgetBytes: 300_000 },
];

export const mediaAssets: MediaAsset[] = Array.from({ length: 56 }, (_, i) => {
  const kind = (["image", "image", "image", "video", "font"] as const)[i % 5];
  const bytes = kind === "video" ? int(1_200_000, 9_800_000) : kind === "font" ? int(28_000, 180_000) : int(24_000, 1_400_000);
  return {
    id: `media-${String(i + 1).padStart(3, "0")}`,
    url: `${DOMAIN}/assets/${kind}-${i + 1}.${kind === "video" ? "mp4" : kind === "font" ? "woff2" : pick(["png", "jpg", "webp", "avif"])}`,
    pageUrl: `${DOMAIN}${pick(paths)}`,
    kind,
    format: kind === "video" ? "mp4" : kind === "font" ? "woff2" : pick(["png", "jpeg", "webp", "avif"]),
    bytes,
    optimizedBytes: Math.round(bytes * (0.28 + rnd() * 0.5)),
    width: kind === "font" ? undefined : int(320, 2400),
    height: kind === "font" ? undefined : int(200, 1600),
    lazyLoaded: i % 3 !== 0,
    responsive: i % 4 !== 0,
    hasWebp: i % 2 === 0,
    hasAvif: i % 5 === 0,
    altText: kind === "image" ? (i % 6 === 0 ? undefined : "Contoso Digital product screenshot") : undefined,
    compressionScore: clamp(40 + int(0, 58)),
  };
});

/* -------------------------------------------------------- accessibility */

const a11yGroups = ["aria", "contrast", "keyboard", "alt-text", "labels", "headings", "landmarks", "focus-order"] as const;

export const a11yViolations: AccessibilityViolation[] = Array.from({ length: 74 }, (_, i) => {
  const group = a11yGroups[i % a11yGroups.length];
  const severity = severities[i % 4];
  return {
    id: `a11y-${String(i + 1).padStart(3, "0")}`,
    code: `WCAG-${(i % 20) + 1}`,
    title: `${group.replace("-", " ")} violation on ${paths[i % paths.length]}`,
    severity,
    status: issueStatuses[i % issueStatuses.length],
    detectedAt: iso(int(0, 18)),
    source: "seo" as const,
    rule: pick(["color-contrast", "label", "aria-required-attr", "image-alt", "heading-order", "region", "tabindex", "link-name"]),
    wcagCriterion: pick(["1.1.1", "1.3.1", "1.4.3", "2.1.1", "2.4.3", "2.4.6", "3.3.2", "4.1.2"]),
    level: pick(["A", "AA", "AAA"] as const),
    group,
    url: `${DOMAIN}${paths[i % paths.length]}`,
    selector: `main > section:nth-child(${int(1, 8)}) > ${pick(["button", "a", "input", "img", "div"])}`,
    help: "Ensure the element exposes an accessible name and meets contrast requirements.",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.9",
    nodes: int(1, 24),
  };
});

const criteria: { criterion: string; principle: AccessibilityMatrixCell["principle"]; level: "A" | "AA" | "AAA" }[] = [
  { criterion: "1.1.1 Non-text Content", principle: "Perceivable", level: "A" },
  { criterion: "1.3.1 Info and Relationships", principle: "Perceivable", level: "A" },
  { criterion: "1.4.3 Contrast (Minimum)", principle: "Perceivable", level: "AA" },
  { criterion: "1.4.11 Non-text Contrast", principle: "Perceivable", level: "AA" },
  { criterion: "2.1.1 Keyboard", principle: "Operable", level: "A" },
  { criterion: "2.4.3 Focus Order", principle: "Operable", level: "A" },
  { criterion: "2.4.6 Headings and Labels", principle: "Operable", level: "AA" },
  { criterion: "2.4.7 Focus Visible", principle: "Operable", level: "AA" },
  { criterion: "3.1.1 Language of Page", principle: "Understandable", level: "A" },
  { criterion: "3.3.2 Labels or Instructions", principle: "Understandable", level: "A" },
  { criterion: "3.3.4 Error Prevention", principle: "Understandable", level: "AA" },
  { criterion: "4.1.2 Name, Role, Value", principle: "Robust", level: "A" },
  { criterion: "4.1.3 Status Messages", principle: "Robust", level: "AA" },
];

export const a11yMatrix: AccessibilityMatrixCell[] = criteria.map((c, i) => {
  const violations = i % 3 === 0 ? int(1, 12) : 0;
  return {
    criterion: c.criterion,
    level: c.level,
    principle: c.principle,
    status: violations > 6 ? "fail" : violations > 0 ? "review" : i % 7 === 0 ? "not-applicable" : "pass",
    violations,
  };
});

/* ----------------------------------------------------- search visibility */

export const indexability: IndexabilityRow[] = pages.map((page, i) => ({
  id: `idx-${i + 1}`,
  url: page.url,
  indexable: page.indexable && page.statusCode === 200,
  reason: !page.indexable ? "noindex directive" : page.statusCode !== 200 ? `HTTP ${page.statusCode}` : "Indexable",
  robots: page.robots,
  canonical: page.canonical,
  inSitemap: i % 8 !== 0,
  statusCode: page.statusCode,
  lastCrawledAt: page.lastCrawledAt,
}));

export const crawlStats: CrawlStat[] = Array.from({ length: 90 }, (_, i) => ({
  date: iso(89 - i),
  crawled: int(180, 640),
  blocked: int(0, 40),
  errors: int(0, 22),
  avgResponseMs: int(210, 940),
}));

export const brokenLinks: BrokenLink[] = Array.from({ length: 28 }, (_, i) => ({
  id: `link-${i + 1}`,
  sourceUrl: `${DOMAIN}${paths[i % paths.length]}`,
  targetUrl: i % 3 === 0 ? `https://partner-${i}.example.com/resource` : `${DOMAIN}/legacy/${i}`,
  statusCode: pick([404, 404, 410, 500, 503]),
  anchor: pick(["read the docs", "download PDF", "partner portal", "changelog", "case study"]),
  internal: i % 3 !== 0,
  occurrences: int(1, 18),
}));

export const internalLinks: InternalLinkNode[] = pages.map((page, i) => ({
  id: `node-${i + 1}`,
  url: page.url,
  depth: page.depth,
  inbound: page.inboundLinks,
  outbound: page.outboundLinks,
  authority: clamp(20 + page.inboundLinks * 1.2),
  orphan: page.inboundLinks === 0,
  cluster: page.path.split("/").filter(Boolean)[0] ?? "root",
}));

export const visibilityHealth: VisibilityHealth = {
  sitemapStatus: { present: true, urls: 248, errors: 3, lastFetchedAt: iso(0, 6), url: `${DOMAIN}/sitemap.xml` },
  robotsStatus: { present: true, disallowAll: false, rules: 12, sitemapDirective: true, url: `${DOMAIN}/robots.txt` },
  canonicalHealth: { correct: 212, missing: 18, conflicting: 6 },
  redirectHealth: { chains: 9, loops: 1, permanent: 42, temporary: 11 },
};

export const aiReadiness: AiReadinessReport = {
  overall: 74,
  evaluatedPages: pages.length,
  generatedAt: iso(0, 3),
  disclaimer:
    "These are structural readiness indicators derived from your own markup and content. They describe how easily automated and AI-assisted systems can parse and attribute your content — they are not a guarantee of visibility in any AI answer surface.",
  signals: [
    { id: "ai-1", label: "Structured content", dimension: "structured-content", score: 78, weight: 0.18, status: "adequate", observation: "68% of pages use semantic sectioning with a single H1.", guidance: "Convert remaining div-based layouts to semantic landmarks." },
    { id: "ai-2", label: "Entity consistency", dimension: "entity-consistency", score: 61, weight: 0.16, status: "weak", observation: "The product is named three different ways across docs and marketing.", guidance: "Adopt one canonical entity name and reinforce it with sameAs links." },
    { id: "ai-3", label: "Semantic organization", dimension: "semantic-organization", score: 80, weight: 0.14, status: "strong", observation: "Topic clusters are coherent with hub pages linking to spokes.", guidance: "Add contextual cross-links between the ledger and checkout clusters." },
    { id: "ai-4", label: "Schema coverage", dimension: "schema-coverage", score: 66, weight: 0.18, status: "adequate", observation: "Organization and Article are present; FAQ and Breadcrumb are sparse.", guidance: "Emit FAQPage on support content and BreadcrumbList on nested routes." },
    { id: "ai-5", label: "Heading clarity", dimension: "heading-clarity", score: 83, weight: 0.12, status: "strong", observation: "Headings are descriptive and question-shaped on 74% of pages.", guidance: "Rewrite generic headings such as 'Overview' with intent-bearing phrasing." },
    { id: "ai-6", label: "Knowledge organization", dimension: "knowledge-organization", score: 71, weight: 0.12, status: "adequate", observation: "Documentation is hierarchical but lacks a machine-readable index.", guidance: "Publish a structured docs index and keep it in the sitemap." },
    { id: "ai-7", label: "Content clarity", dimension: "content-clarity", score: 76, weight: 0.1, status: "adequate", observation: "Average reading grade is 11 with 14% passive voice.", guidance: "Open long pages with a two-sentence factual summary." },
  ],
};

/* ------------------------------------------------------------ competitors */

export const competitors: Competitor[] = [
  { id: "comp-1", name: "Northwind Commerce", domain: "northwind-commerce.com", tracked: true, lastComparedAt: iso(2), scores: scoreSet(81), keywordCoverage: 72, contentDepth: 84, schemaTypes: ["Organization", "Product", "FAQPage", "BreadcrumbList"], dataSource: "manual" },
  { id: "comp-2", name: "Fabrikam Pay", domain: "fabrikampay.io", tracked: true, lastComparedAt: iso(5), scores: scoreSet(74), keywordCoverage: 64, contentDepth: 69, schemaTypes: ["Organization", "Article"], dataSource: "manual" },
  { id: "comp-3", name: "Adventure Ledger", domain: "adventureledger.com", tracked: false, scores: scoreSet(68), keywordCoverage: 51, contentDepth: 58, schemaTypes: ["Organization"], dataSource: "manual" },
  { id: "comp-4", name: "Tailspin Checkout", domain: "tailspin-checkout.com", tracked: true, lastComparedAt: iso(9), scores: scoreSet(88), keywordCoverage: 86, contentDepth: 91, schemaTypes: ["Organization", "Product", "Review", "FAQPage", "VideoObject"], dataSource: "manual" },
];

/* ----------------------------------------------------------------- tasks */

const taskStatuses: TaskStatus[] = ["backlog", "todo", "in-progress", "in-review", "done", "blocked"];
const priorities: Priority[] = [Priority.Critical, Priority.High, Priority.Medium, Priority.Low];

export const tasks: OptimizationTask[] = Array.from({ length: 32 }, (_, i) => {
  const issue = issues[i * 3];
  const status = taskStatuses[i % taskStatuses.length];
  return {
    id: `seo-task-${String(i + 1).padStart(3, "0")}`,
    title: issue.title,
    description: `${issue.description} ${issue.recommendation}`,
    category: issue.category,
    issueIds: [issue.id, issues[(i * 3 + 1) % issues.length].id],
    priority: priorities[i % priorities.length],
    status,
    progress: status === "done" ? 100 : status === "in-review" ? int(70, 95) : status === "in-progress" ? int(20, 70) : 0,
    seoImpact: issue.seoImpact,
    businessImpact: impacts[i % impacts.length],
    estimatedHours: Number((issue.effortHours * 1.4).toFixed(1)),
    difficulty: issue.difficulty,
    suggestedOwner: pick(["Web Platform", "Content Team", "Design Systems", "Infrastructure", "Growth"]),
    ownerId: i % 3 === 0 ? `user-${(i % 6) + 1}` : undefined,
    ownerName: i % 3 === 0 ? owners[i % owners.length] : undefined,
    dueDate: iso(-int(1, 21)),
    createdAt: iso(int(2, 30)),
    updatedAt: iso(int(0, 2), int(0, 20)),
    labels: [issue.category, issue.difficulty],
    history: [
      { id: `${i}-h1`, at: iso(int(10, 30)), actor: "SEO engine", action: "created", note: "Generated from crawl finding" },
      { id: `${i}-h2`, at: iso(int(3, 9)), actor: pick(owners), action: "status", from: "backlog", to: status },
    ],
  };
});

/* --------------------------------------------------------------- reports */

export const reports: SeoReport[] = Array.from({ length: 18 }, (_, i) => ({
  id: `seo-report-${String(i + 1).padStart(3, "0")}`,
  name: `${(["Executive", "Technical", "SEO", "Performance", "Accessibility", "Content"] as const)[i % 6]} report — ${audits[i % audits.length].name}`,
  kind: (["executive", "technical", "seo", "performance", "accessibility", "content"] as const)[i % 6],
  auditId: audits[i % audits.length].id,
  generatedAt: iso(int(0, 20), int(0, 20)),
  generatedBy: pick(owners),
  format: (["pdf", "xlsx", "csv", "json"] as const)[i % 4],
  sizeBytes: int(48_000, 4_800_000),
  status: i === 0 ? "generating" : i === 1 ? "queued" : i % 11 === 0 ? "failed" : "ready",
  sections: ["Scores", "Findings", "Recommendations", "Trends", "Appendix"],
}));

/* -------------------------------------------------------------- settings */

export const settings: SeoSettings = {
  auditPolicy: {
    defaultScope: "full-site",
    maxPages: 500,
    schedule: "weekly",
    respectRobots: true,
    includeSubdomains: false,
    blockDeploymentOnCritical: true,
  },
  scoringRules: [
    { category: "technical", weight: 20, failThreshold: 60, warnThreshold: 75 },
    { category: "content", weight: 18, failThreshold: 55, warnThreshold: 70 },
    { category: "performance", weight: 20, failThreshold: 60, warnThreshold: 80 },
    { category: "accessibility", weight: 16, failThreshold: 70, warnThreshold: 85 },
    { category: "schema", weight: 10, failThreshold: 50, warnThreshold: 70 },
    { category: "indexability", weight: 8, failThreshold: 70, warnThreshold: 85 },
    { category: "ai-readiness", weight: 8, failThreshold: 55, warnThreshold: 72 },
  ],
  notificationRules: [
    { id: "nr-1", event: "audit-complete", channel: "in-app", target: "seo-team", enabled: true },
    { id: "nr-2", event: "score-drop", channel: "slack", target: "#seo-alerts", enabled: true },
    { id: "nr-3", event: "critical-issue", channel: "email", target: "web-platform@contoso.com", enabled: true },
    { id: "nr-4", event: "task-overdue", channel: "webhook", target: "https://hooks.contoso.com/seo", enabled: false },
  ],
  defaultReports: [
    { kind: "executive", format: "pdf", enabled: true },
    { kind: "technical", format: "xlsx", enabled: true },
    { kind: "accessibility", format: "pdf", enabled: false },
    { kind: "performance", format: "csv", enabled: false },
  ],
  taskTemplates: [
    { id: "tt-1", name: "Metadata remediation", category: "technical", difficulty: "easy", estimatedHours: 2, checklist: ["Audit affected URLs", "Draft titles and descriptions", "Ship and recheck"] },
    { id: "tt-2", name: "Core Web Vitals fix", category: "performance", difficulty: "hard", estimatedHours: 12, checklist: ["Profile the route", "Reduce main-thread work", "Verify field data"] },
    { id: "tt-3", name: "WCAG remediation", category: "accessibility", difficulty: "moderate", estimatedHours: 6, checklist: ["Reproduce with screen reader", "Fix semantics", "Regression test"] },
    { id: "tt-4", name: "Structured data rollout", category: "schema", difficulty: "moderate", estimatedHours: 5, checklist: ["Model the entity", "Emit JSON-LD", "Validate"] },
  ],
};

/* ------------------------------------------------------------ aggregates */

export const currentScores: SeoScoreSet = {
  overall: 78,
  technical: 82,
  content: 74,
  performance: 68,
  accessibility: 85,
  schema: 63,
  aiReadiness: 74,
};

export const opportunities: SeoOpportunity[] = [
  { id: "opp-1", title: "Ship AVIF for hero imagery across marketing pages", category: "media", affectedPages: 18, estimatedGain: 9, difficulty: "easy", impact: "high" },
  { id: "opp-2", title: "Add Organization + Breadcrumb schema sitewide", category: "schema", affectedPages: 248, estimatedGain: 8, difficulty: "moderate", impact: "high" },
  { id: "opp-3", title: "Split the marketing JavaScript bundle by route", category: "performance", affectedPages: 24, estimatedGain: 7, difficulty: "hard", impact: "critical" },
  { id: "opp-4", title: "Write meta descriptions for 22 orphaned docs pages", category: "technical", affectedPages: 22, estimatedGain: 6, difficulty: "trivial", impact: "medium" },
  { id: "opp-5", title: "Resolve contrast failures in the pricing table", category: "accessibility", affectedPages: 4, estimatedGain: 4, difficulty: "easy", impact: "medium" },
  { id: "opp-6", title: "Standardise product entity naming for AI discovery", category: "ai-readiness", affectedPages: 61, estimatedGain: 5, difficulty: "moderate", impact: "high" },
];

export const seoTrend: TimeSeriesPoint[] = Array.from({ length: 90 }, (_, i) => ({
  date: iso(89 - i),
  overall: clamp(64 + i * 0.16 + Math.sin(i / 6) * 3),
  technical: clamp(70 + i * 0.13 + Math.sin(i / 5) * 3),
  content: clamp(62 + i * 0.14 + Math.cos(i / 7) * 4),
  accessibility: clamp(74 + i * 0.12 + Math.sin(i / 8) * 2),
}));

export const performanceTrend: TimeSeriesPoint[] = Array.from({ length: 90 }, (_, i) => ({
  date: iso(89 - i),
  lcp: Number((3.8 - i * 0.008 + Math.sin(i / 5) * 0.2).toFixed(2)),
  inp: Number((240 - i * 0.5 + Math.sin(i / 4) * 12).toFixed(0)),
  cls: Number((0.19 - i * 0.0006 + Math.cos(i / 6) * 0.01).toFixed(3)),
  score: clamp(58 + i * 0.14 + Math.sin(i / 7) * 3),
}));

/* ------------------------------------------------- derived lookup tables */

/** Schema types the platform detects, in coverage-report order. */
export const schemaTypeList: SchemaTypeName[] = schemaTypes;

/** Expected entity count per schema type across the crawled surface. */
export const schemaExpected: Record<SchemaTypeName, number> = {
  Organization: 1,
  LocalBusiness: 2,
  Product: 6,
  Article: 8,
  FAQPage: 4,
  BreadcrumbList: 12,
  Review: 5,
  VideoObject: 3,
  Event: 2,
  JobPosting: 4,
  Custom: 2,
};

/** Issue codes belonging to each technical-SEO check group. */
export const technicalGroupCodes: Record<TechnicalCheckGroup, string[]> = (
  Object.keys(technicalLabels) as TechnicalCheckGroup[]
).reduce(
  (acc, group) => {
    acc[group] = issueTemplates.filter((t) => t.group === group).map((t) => t.code);
    return acc;
  },
  {} as Record<TechnicalCheckGroup, string[]>,
);

/** Issue counts per SEO category, for the dashboard distribution chart. */
export function seoCategoriesDistribution(source: SeoIssue[] = issues) {
  const counts = new Map<SeoCategory, { category: SeoCategory; critical: number; high: number; medium: number; low: number }>();
  for (const issue of source) {
    const row = counts.get(issue.category) ?? { category: issue.category, critical: 0, high: 0, medium: 0, low: 0 };
    if (issue.severity === Severity.Critical) row.critical += 1;
    else if (issue.severity === Severity.High) row.high += 1;
    else if (issue.severity === Severity.Medium) row.medium += 1;
    else row.low += 1;
    counts.set(issue.category, row);
  }
  return [...counts.values()].sort(
    (a, b) => b.critical + b.high + b.medium + b.low - (a.critical + a.high + a.medium + a.low),
  );
}
