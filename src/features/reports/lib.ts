/** Shared display helpers for the Reports module. */
import type { TokenTone } from "@/shared/utils/mappings";
import type { GeneratedReport, ReportModule } from "@/services/reports/types";

export const reportModules: ReportModule[] = [
  "release",
  "automation",
  "security",
  "quality",
  "ai-review",
  "compliance",
  "platform",
];

export const reportAudiences = [
  "executive",
  "developer",
  "qa",
  "security",
  "compliance",
  "client",
] as const;

export const generatedStatusTone: Record<GeneratedReport["status"], TokenTone> = {
  queued: "muted",
  generating: "info",
  ready: "success",
  failed: "critical",
};

export const moduleLabels: Record<ReportModule, string> = {
  release: "Release",
  automation: "Automation",
  security: "Security",
  quality: "Quality",
  "ai-review": "AI Review",
  compliance: "Compliance",
  platform: "Platform",
};
