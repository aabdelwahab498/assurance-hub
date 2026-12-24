/**
 * Deterministic Platform Reports reference dataset.
 * Pure data generation — no business logic.
 */
import type { ExportFormat, ReportType } from "@/shared/enums";
import type { GeneratedReport, ReportDefinition, ReportModule, ScheduledReport } from "./types";

const NOW = Date.UTC(2026, 6, 31, 9, 0, 0);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry(20260901);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hours = 0) => new Date(NOW - daysAgo * 86400000 - hours * 3600000).toISOString();
const future = (daysAhead: number, hours = 0) => new Date(NOW + daysAhead * 86400000 + hours * 3600000).toISOString();

const owners = ["A. Rahman", "L. Okafor", "M. Dvorak", "S. Iyer", "K. Lindqvist", "T. Moreau", "J. Alvarez"];

export const reportDefinitions: ReportDefinition[] = [
  {
    id: "rpt-exec-summary",
    name: "Executive Summary",
    module: "platform",
    type: "executive",
    audience: "executive",
    description: "Cross-module posture snapshot for leadership: readiness, risk, quality and security trends.",
    sections: ["Portfolio health", "Release readiness", "Risk heatmap", "Cost of quality", "Key recommendations"],
    formats: ["pdf", "xlsx"],
    lastGeneratedAt: iso(2, 4),
  },
  {
    id: "rpt-release-readiness",
    name: "Release Readiness Report",
    module: "release",
    type: "release",
    audience: "developer",
    description: "Dimension scores, quality gates and blocking issues for the active release assessment.",
    sections: ["Readiness score", "Quality gates", "Pipeline stages", "Blocking issues"],
    formats: ["pdf", "csv"],
    lastGeneratedAt: iso(1, 2),
  },
  {
    id: "rpt-automation-coverage",
    name: "Automation Coverage Report",
    module: "automation",
    type: "coverage",
    audience: "qa",
    description: "Suite pass rates, flake trends and execution throughput across environments.",
    sections: ["Suite pass rate", "Flaky tests", "Execution duration", "Coverage by platform"],
    formats: ["csv", "xlsx"],
    lastGeneratedAt: iso(5, 1),
  },
  {
    id: "rpt-vulnrevealer-ar",
    name: "تقرير فحص الأمان VulnRevealer (عربي RTL)",
    module: "security",
    type: "security",
    audience: "security",
    description: "تقرير أمان عربي (RTL) شامل من محرك VulnRevealer يضم الملخص التنفيذي، الثغرات، سجل التغطية، والتحقق بعد الإصلاح.",
    sections: ["الملخص التنفيذي", "تفاصيل الثغرات والأدلة المنقّحة", "سجل التغطية (Coverage)", "نتائج إعادة الفحص بعد الإصلاح"],
    formats: ["html", "markdown", "json", "sarif", "csv"],
    supportedLanguages: ["ar", "en"],
    defaultLanguage: "ar",
    lastGeneratedAt: iso(0, 2),
  },
  {
    id: "rpt-security-posture",
    name: "Security Posture Report",
    module: "security",
    type: "security",
    audience: "security",
    description: "Vulnerability inventory, exposure surface and remediation SLAs.",
    sections: ["Findings by severity", "Attack surface", "Remediation SLA", "Compliance mapping"],
    formats: ["pdf", "csv"],
    lastGeneratedAt: iso(3, 6),
  },
  {
    id: "rpt-quality-scorecard",
    name: "Quality Scorecard",
    module: "quality",
    type: "quality",
    audience: "developer",
    description: "Code quality, technical debt and test effectiveness scorecards per project.",
    sections: ["Quality score", "Technical debt", "Test effectiveness", "Hotspots"],
    formats: ["pdf", "xlsx", "csv"],
    lastGeneratedAt: iso(7, 3),
  },
  {
    id: "rpt-compliance-attestation",
    name: "Compliance Attestation Pack",
    module: "compliance",
    type: "compliance",
    audience: "compliance",
    description: "Control coverage and attestation evidence for active regulatory frameworks.",
    sections: ["Framework coverage", "Control status", "Evidence log", "Exceptions"],
    formats: ["pdf"],
    lastGeneratedAt: iso(10, 0),
  },
  {
    id: "rpt-ai-review-summary",
    name: "AI Review Summary",
    module: "ai-review",
    type: "quality",
    audience: "developer",
    description: "AI-authored recommendations, confidence scores and applied patch outcomes.",
    sections: ["Recommendations", "Confidence distribution", "Patch outcomes"],
    formats: ["csv", "pdf"],
    lastGeneratedAt: iso(4, 8),
  },
  {
    id: "rpt-client-status",
    name: "Client Status Report",
    module: "platform",
    type: "executive",
    audience: "client",
    description: "Externally shareable summary of delivery status, quality and open risks.",
    sections: ["Delivery status", "Quality summary", "Open risks", "Next milestones"],
    formats: ["pdf"],
    lastGeneratedAt: iso(14, 0),
  },
];

const frequencies: ScheduledReport["frequency"][] = ["daily", "weekly", "monthly", "custom"];
const cronByFrequency: Record<ScheduledReport["frequency"], string> = {
  daily: "0 6 * * *",
  weekly: "0 7 * * 1",
  monthly: "0 8 1 * *",
  custom: "0 */6 * * *",
};
const domains = ["contoso.com", "atlas.io", "fieldops.dev"];

export const scheduledReports: ScheduledReport[] = Array.from({ length: 9 }, (_, i) => {
  const report = reportDefinitions[i % reportDefinitions.length];
  const frequency = pick(frequencies);
  const enabled = i % 5 !== 4;
  return {
    id: `sch-rpt-${String(i + 1).padStart(3, "0")}`,
    reportId: report.id,
    reportName: report.name,
    frequency,
    cron: cronByFrequency[frequency],
    format: pick(report.formats),
    recipients: Array.from({ length: int(1, 3) }, () => `${pick(owners).toLowerCase().replace(/[^a-z]/g, ".")}@${pick(domains)}`),
    enabled,
    nextRunAt: future(int(1, 20), int(0, 12)),
    lastRunAt: i % 6 === 5 ? undefined : iso(int(1, 15), int(0, 10)),
    createdBy: pick(owners),
    createdAt: iso(int(20, 120)),
  } satisfies ScheduledReport;
});

const statuses: GeneratedReport["status"][] = ["ready", "ready", "ready", "generating", "failed", "queued"];

export const generatedReports: GeneratedReport[] = Array.from({ length: 34 }, (_, i) => {
  const report = reportDefinitions[i % reportDefinitions.length];
  const status = i < 3 ? "ready" : pick(statuses);
  const format: ExportFormat = pick(report.formats);
  return {
    id: `gen-rpt-${String(1200 - i).padStart(4, "0")}`,
    reportId: report.id,
    reportName: report.name,
    module: report.module,
    format,
    status,
    sizeBytes: status === "ready" ? int(180_000, 9_400_000) : undefined,
    generatedBy: pick(owners),
    generatedAt: iso(i, int(0, 20)),
    scheduledReportId: i % 4 === 0 ? scheduledReports[i % scheduledReports.length].id : undefined,
  } satisfies GeneratedReport;
});

export type { ReportType, ReportModule };
