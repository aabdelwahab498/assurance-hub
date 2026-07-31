/**
 * In-memory adapter for the AI Home Experience.
 * Deterministic data + a simulated mission pipeline engine.
 */
import { UserRole } from "@/shared/enums";
import type {
  HomeContext,
  HomePersona,
  HomeRecommendation,
  HomeService,
  HealthDimension,
  LearningCard,
  Mission,
  MissionCard,
  MissionStage,
  ProductHealth,
  QuickPrompt,
  RecentWorkItem,
} from "./types";

const delay = <T,>(value: T, ms = 260): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

const quickPrompts: QuickPrompt[] = [
  { id: "analyze", label: "Analyze my website", description: "Full-stack audit across quality, security, SEO and performance.", icon: "Globe", href: "/projects", category: "analysis" },
  { id: "smoke", label: "Run Smoke Testing", description: "Validate critical user journeys before every deploy.", icon: "FlaskConical", href: "/automation/plans", category: "testing" },
  { id: "security", label: "Run Security Scan", description: "SAST, DAST, dependency and secret detection in one pass.", icon: "ShieldCheck", href: "/security/scans", category: "security" },
  { id: "seo", label: "Improve SEO", description: "Fix crawlability, indexation and content gaps.", icon: "Search", href: "/seo", category: "growth" },
  { id: "performance", label: "Improve Performance", description: "Diagnose Core Web Vitals and rendering bottlenecks.", icon: "Gauge", href: "/seo/vitals", category: "growth" },
  { id: "a11y", label: "Check Accessibility", description: "WCAG 2.2 conformance findings with guided fixes.", icon: "Accessibility", href: "/seo/accessibility", category: "growth" },
  { id: "ux", label: "Analyze User Experience", description: "Journey friction, layout stability and interaction quality.", icon: "MousePointerClick", href: "/quality", category: "analysis" },
  { id: "report", label: "Generate Executive Report", description: "Board-ready summary of assurance posture.", icon: "FileBarChart", href: "/reports", category: "delivery" },
  { id: "fix", label: "Fix Critical Issues", description: "AI-generated patches with verification evidence.", icon: "Wrench", href: "/remediation/fix", category: "security" },
  { id: "release", label: "Prepare for Production", description: "Run the release readiness gates and sign-off.", icon: "Rocket", href: "/release", category: "delivery" },
  { id: "code", label: "Review My Code", description: "Repository-wide AI code review.", icon: "Code2", href: "/quality", category: "analysis", comingSoon: true },
  { id: "api", label: "Analyze API", description: "Contract, authz and abuse-case testing for APIs.", icon: "Network", href: "/security/api", category: "security", comingSoon: true },
];

const missionCards: MissionCard[] = [
  { id: "automation", title: "Automation Testing", purpose: "Author, schedule and execute end-to-end suites across browsers and devices.", href: "/automation", icon: "FlaskConical", accent: "info", metricLabel: "Pass rate", metricValue: "94.2%" },
  { id: "smoke", title: "Smoke Testing", purpose: "Verify critical paths in minutes on every build.", href: "/automation/plans", icon: "Flame", accent: "warning", metricLabel: "Avg duration", metricValue: "3m 12s" },
  { id: "regression", title: "Regression Testing", purpose: "Catch behavioural drift with historical baselines.", href: "/automation/suites", icon: "Repeat", accent: "info", metricLabel: "Suites", metricValue: "38" },
  { id: "security", title: "AI Security", purpose: "Detect, triage and explain vulnerabilities across the attack surface.", href: "/security", icon: "ShieldCheck", accent: "critical", metricLabel: "Open critical", metricValue: "3" },
  { id: "seo", title: "SEO Intelligence", purpose: "Grow organic visibility with technical and content intelligence.", href: "/seo", icon: "Search", accent: "success", metricLabel: "Visibility", metricValue: "72" },
  { id: "performance", title: "Performance Intelligence", purpose: "Track Core Web Vitals and pinpoint slow rendering paths.", href: "/seo/vitals", icon: "Gauge", accent: "primary", metricLabel: "LCP p75", metricValue: "2.9s" },
  { id: "accessibility", title: "Accessibility", purpose: "Meet WCAG conformance with prioritised, guided remediation.", href: "/seo/accessibility", icon: "Accessibility", accent: "info", metricLabel: "Score", metricValue: "88" },
  { id: "remediation", title: "AI Remediation", purpose: "Turn findings into reviewed patches with verification evidence.", href: "/remediation", icon: "Stethoscope", accent: "warning", metricLabel: "Plan progress", metricValue: "78%" },
  { id: "release", title: "Release Readiness", purpose: "Score every release candidate against your quality gates.", href: "/release", icon: "Rocket", accent: "success", metricLabel: "Readiness", metricValue: "91%" },
  { id: "reports", title: "Executive Reports", purpose: "Share assurance posture with stakeholders on a schedule.", href: "/reports", icon: "FileBarChart", accent: "primary", metricLabel: "Scheduled", metricValue: "6" },
];

const recommendations: HomeRecommendation[] = [
  { id: "lcp", title: "Your homepage loads slowly", detail: "Largest Contentful Paint is 4.1s on mobile — hero image and render-blocking CSS dominate the critical path.", impactLabel: "Estimated improvement", impactValue: "42%", severity: "high", actionLabel: "Improve LCP", actionHref: "/seo/vitals", module: "Performance" },
  { id: "alt", title: "6 images have no alt text", detail: "Accessibility and image search both suffer. AI can draft descriptive alt text for review.", impactLabel: "Accessibility gain", impactValue: "+7 pts", severity: "medium", actionLabel: "Generate alt text", actionHref: "/seo/media", module: "Accessibility" },
  { id: "sec", title: "3 critical security findings require attention", detail: "Two injection flaws and one exposed credential were confirmed by the latest scan.", impactLabel: "Risk reduction", impactValue: "High", severity: "critical", actionLabel: "Open AI Remediation", actionHref: "/remediation/findings", module: "Security" },
  { id: "meta", title: "Meta descriptions missing on 14 pages", detail: "Search engines are generating snippets for you. Generate on-brand descriptions with AI.", impactLabel: "CTR uplift", impactValue: "+11%", severity: "low", actionLabel: "Generate with AI", actionHref: "/seo/content", module: "SEO" },
  { id: "flaky", title: "4 automation tests are flaky", detail: "Intermittent failures in checkout suite reduce trust in the pipeline signal.", impactLabel: "Signal quality", impactValue: "+18%", severity: "medium", actionLabel: "Review suites", actionHref: "/automation/suites", module: "Automation" },
];

const trend = (base: number, spread: number) =>
  Array.from({ length: 12 }, (_, i) => Math.round(base + Math.sin(i / 2) * spread + (i - 6) * 0.6));

const dimensions: HealthDimension[] = [
  { id: "security", label: "Security", score: 76, delta: 2.4, trend: trend(74, 4) },
  { id: "seo", label: "SEO", score: 72, delta: 5.1, trend: trend(68, 5) },
  { id: "performance", label: "Performance", score: 68, delta: -1.8, trend: trend(70, 3) },
  { id: "accessibility", label: "Accessibility", score: 88, delta: 3.2, trend: trend(85, 3) },
  { id: "automation", label: "Automation", score: 94, delta: 0.9, trend: trend(92, 2) },
  { id: "business", label: "Business Readiness", score: 91, delta: 4.5, trend: trend(86, 4) },
];

const learning: LearningCard[] = [
  { id: "smoke", title: "What is Smoke Testing?", summary: "Why a small, fast suite protects every deployment and how to choose the right checks.", readingMinutes: 4, topic: "Testing", href: "/automation/plans" },
  { id: "seo", title: "Why SEO matters", summary: "How technical health, content quality and authority combine into organic visibility.", readingMinutes: 6, topic: "Growth", href: "/seo" },
  { id: "vitals", title: "Understanding Core Web Vitals", summary: "LCP, INP and CLS explained with the engineering levers that move each metric.", readingMinutes: 7, topic: "Performance", href: "/seo/vitals" },
  { id: "owasp", title: "OWASP Top 10", summary: "The ten risk categories every engineering team should design against.", readingMinutes: 9, topic: "Security", href: "/security/vulnerabilities" },
  { id: "a11y", title: "Accessibility Basics", summary: "Perceivable, operable, understandable and robust — WCAG in practical terms.", readingMinutes: 5, topic: "Accessibility", href: "/seo/accessibility" },
  { id: "prod", title: "Preparing for Production", summary: "Gates, evidence and sign-off: what a defensible release process looks like.", readingMinutes: 8, topic: "Delivery", href: "/release/checklist" },
];

const now = Date.now();
const iso = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

let recentWork: RecentWorkItem[] = [
  { id: "rw-1", kind: "website", title: "northwind-commerce.com", subtitle: "Full audit · 128 pages crawled", href: "/projects", updatedAt: iso(24), status: "attention", pinned: true },
  { id: "rw-2", kind: "scan", title: "Security scan #4821", subtitle: "DAST + dependency · 3 critical", href: "/security/scans", updatedAt: iso(68), status: "running", pinned: false },
  { id: "rw-3", kind: "report", title: "Q3 Executive Assurance Report", subtitle: "Generated · shared with 8 stakeholders", href: "/reports", updatedAt: iso(240), status: "healthy", pinned: true },
  { id: "rw-4", kind: "project", title: "Atlas Payments API", subtitle: "Release candidate 2.14.0 · readiness 91%", href: "/release", updatedAt: iso(410), status: "healthy", pinned: false },
  { id: "rw-5", kind: "website", title: "staging.northwind-commerce.com", subtitle: "Smoke suite · 2 failing journeys", href: "/automation/runs", updatedAt: iso(900), status: "failed", pinned: false },
  { id: "rw-6", kind: "scan", title: "SEO audit · marketing site", subtitle: "Visibility 72 · 14 missing meta descriptions", href: "/seo/audits", updatedAt: iso(1500), status: "attention", pinned: false },
];

const personaCopy: Record<HomePersona, { message: string }> = {
  new: { message: "I can analyze your website end to end — testing, security, SEO, performance and accessibility — then hand you prioritised fixes. Let's start with your first URL." },
  returning: { message: "I can help you analyze your website, improve performance, detect security risks, optimize SEO and prepare your product for production. What would you like to do today?" },
  developer: { message: "Three critical findings have AI patches ready for review, and the checkout suite is flaky. Want me to walk you through the technical queue?" },
  qa: { message: "Two smoke journeys are failing on staging and four tests are flaky. I can re-run the affected suites and summarise the regression risk." },
  security: { message: "Your attack surface changed this week: 3 critical and 7 high findings are unresolved. I can triage them by exploitability and draft remediation." },
  executive: { message: "Overall product health is 82 and trending up. Release readiness sits at 91% with one blocking gate remaining." },
  admin: { message: "Platform health is nominal across all control-plane components. Two integrations need re-authentication this week." },
};

const stageTemplate: { id: string; label: string; description: string; logs: string[] }[] = [
  { id: "discovery", label: "Website Discovery", description: "Resolving DNS, TLS and canonical host", logs: ["Resolving host…", "TLS 1.3 handshake OK", "Canonical host confirmed"] },
  { id: "tech", label: "Technology Detection", description: "Fingerprinting frameworks, CDN and analytics", logs: ["Detected React 19", "CDN: Cloudflare", "Analytics: GA4"] },
  { id: "crawl", label: "Crawling", description: "Traversing sitemap and internal links", logs: ["Sitemap parsed · 128 URLs", "Crawled 64/128", "Crawl complete"] },
  { id: "smoke", label: "Smoke Testing", description: "Executing critical user journeys", logs: ["Journey: home → search", "Journey: add to cart", "2 journeys need review"] },
  { id: "seo", label: "SEO Analysis", description: "Indexability, metadata and content quality", logs: ["Indexable: 119/128", "14 missing meta descriptions"] },
  { id: "performance", label: "Performance Analysis", description: "Core Web Vitals field and lab metrics", logs: ["LCP 4.1s (mobile)", "INP 210ms", "CLS 0.04"] },
  { id: "accessibility", label: "Accessibility Analysis", description: "WCAG 2.2 automated conformance checks", logs: ["6 images missing alt text", "Contrast issues: 2"] },
  { id: "security", label: "Security Analysis", description: "Headers, dependencies and injection surfaces", logs: ["CSP missing", "3 critical findings"] },
  { id: "ai", label: "AI Recommendations", description: "Prioritising fixes by impact and effort", logs: ["Ranking 24 opportunities", "Top action: improve LCP"] },
  { id: "report", label: "Executive Report", description: "Compiling stakeholder-ready summary", logs: ["Rendering report", "Report ready"] },
];

const STAGE_SECONDS = 6;
const missions = new Map<string, { target: string; startedAt: number; cancelled: boolean }>();

function buildMission(id: string, record: { target: string; startedAt: number; cancelled: boolean }): Mission {
  const elapsed = (Date.now() - record.startedAt) / 1000;
  const total = stageTemplate.length * STAGE_SECONDS;
  const clamped = Math.min(elapsed, total);
  const stages: MissionStage[] = stageTemplate.map((stage, index) => {
    const start = index * STAGE_SECONDS;
    const raw = ((clamped - start) / STAGE_SECONDS) * 100;
    const progress = Math.max(0, Math.min(100, Math.round(raw)));
    const state: MissionStage["state"] =
      record.cancelled && progress > 0 && progress < 100
        ? "failed"
        : progress >= 100
          ? "done"
          : progress > 0
            ? "running"
            : "pending";
    const visibleLogs = Math.ceil((progress / 100) * stage.logs.length);
    return { ...stage, state, progress, logs: stage.logs.slice(0, visibleLogs) };
  });

  const progress = Math.round((clamped / total) * 100);
  const current = stages.find((s) => s.state === "running") ?? stages[stages.length - 1];

  return {
    id,
    target: record.target,
    startedAt: new Date(record.startedAt).toISOString(),
    status: record.cancelled ? "failed" : progress >= 100 ? "completed" : "running",
    progress: record.cancelled ? progress : progress,
    etaSeconds: Math.max(0, Math.round(total - clamped)),
    currentStageId: current.id,
    stages,
    resultHref: "/",
  };
}

function normalizeTarget(input: string) {
  const trimmed = input.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  return trimmed.toLowerCase();
}

export const homeService: HomeService = {
  async getContext(persona = "returning") {
    const copy = personaCopy[persona] ?? personaCopy.returning;
    const context: HomeContext = {
      userName: "Ahmed",
      role: UserRole.Admin,
      persona,
      greeting: persona === "new" ? "Welcome!" : "Welcome back.",
      copilotMessage: copy.message,
      organization: "Northwind Technologies",
      signals:
        persona === "new"
          ? [
              {
                id: "sig-first",
                kind: "first-visit",
                title: "Let's analyze your first website",
                message: "Enter a URL above and I'll run discovery, testing, security, SEO, performance and accessibility in a single pass.",
                tone: "info",
                actionLabel: "Start onboarding",
                actionHref: "/projects",
              },
            ]
          : [
              {
                id: "sig-scan",
                kind: "active-scan",
                title: "Your scan is still running",
                message: "Security scan #4821 on northwind-commerce.com is 62% complete.",
                progress: 62,
                tone: "info",
                actionLabel: "Resume monitoring",
                actionHref: "/security/scans",
              },
              {
                id: "sig-issues",
                kind: "unresolved-issues",
                title: "We found unresolved issues",
                message: "Would you like to continue fixing them?",
                tone: "critical",
                actionLabel: "Continue fixing",
                actionHref: "/remediation/findings",
                metrics: [
                  { label: "Critical", value: "3", tone: "critical" },
                  { label: "High", value: "7", tone: "high" },
                ],
              },
              {
                id: "sig-remediation",
                kind: "remediation",
                title: "Your remediation plan is 78% complete",
                message: "Four tasks remain, two are awaiting verification evidence.",
                progress: 78,
                tone: "warning",
                actionLabel: "Continue working",
                actionHref: "/remediation/roadmap",
              },
              {
                id: "sig-release",
                kind: "release-pending",
                title: "Release readiness is 91%",
                message: "Complete final validation to unlock the go/no-go decision.",
                progress: 91,
                tone: "success",
                actionLabel: "Complete validation",
                actionHref: "/release/checklist",
              },
            ],
    };
    return delay(context);
  },

  getQuickPrompts: () => delay(quickPrompts),
  getMissionCards: () => delay(missionCards),
  getRecommendations: () => delay(recommendations),

  getProductHealth: () =>
    delay<ProductHealth>({
      overall: Math.round(dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length),
      overallDelta: 2.3,
      updatedAt: iso(12),
      dimensions,
    }),

  getRecentWork: () =>
    delay(
      [...recentWork].sort((a, b) =>
        a.pinned === b.pinned ? b.updatedAt.localeCompare(a.updatedAt) : a.pinned ? -1 : 1,
      ),
    ),

  async togglePinned(id, pinned) {
    recentWork = recentWork.map((item) => (item.id === id ? { ...item, pinned } : item));
    const updated = recentWork.find((item) => item.id === id);
    if (!updated) throw new Error(`Recent item "${id}" not found`);
    return delay(updated, 120);
  },

  getLearningCards: () => delay(learning),

  async startAnalysis(target) {
    const normalized = normalizeTarget(target);
    if (!normalized || !/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(normalized)) {
      throw new Error("Enter a valid website URL, for example example.com");
    }
    const id = `mission-${Date.now().toString(36)}`;
    missions.set(id, { target: normalized, startedAt: Date.now(), cancelled: false });
    return delay(buildMission(id, missions.get(id)!), 180);
  },

  async getMission(id) {
    const record = missions.get(id);
    if (!record) throw new Error(`Mission "${id}" not found`);
    return buildMission(id, record);
  },

  async cancelMission(id) {
    const record = missions.get(id);
    if (!record) throw new Error(`Mission "${id}" not found`);
    record.cancelled = true;
    return buildMission(id, record);
  },
};

export * from "./types";

export * from "./actions";
