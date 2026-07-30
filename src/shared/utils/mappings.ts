/**
 * Status, severity, risk and color mapping helpers.
 * All colors resolve to semantic design tokens — never raw hex values.
 */
import {
  ApprovalStatus,
  ExecutionResult,
  ExecutionStatus,
  IssueStatus,
  NotificationType,
  Priority,
  RiskLevel,
  SEVERITY_ORDER,
  Severity,
} from "@/shared/enums";

export type TokenTone =
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "success"
  | "info"
  | "muted"
  | "primary";

export interface ToneStyle {
  text: string;
  bg: string;
  border: string;
  badge: string;
}

export const toneStyles: Record<TokenTone, ToneStyle> = {
  critical: {
    text: "text-critical",
    bg: "bg-critical/10",
    border: "border-critical/30",
    badge: "bg-critical/10 text-critical border-critical/30",
  },
  high: {
    text: "text-high",
    bg: "bg-high/10",
    border: "border-high/30",
    badge: "bg-high/10 text-high border-high/30",
  },
  medium: {
    text: "text-medium",
    bg: "bg-medium/10",
    border: "border-medium/30",
    badge: "bg-medium/10 text-medium border-medium/30",
  },
  low: {
    text: "text-low",
    bg: "bg-low/10",
    border: "border-low/30",
    badge: "bg-low/10 text-low border-low/30",
  },
  success: {
    text: "text-success",
    bg: "bg-success/10",
    border: "border-success/30",
    badge: "bg-success/10 text-success border-success/30",
  },
  info: {
    text: "text-info",
    bg: "bg-info/10",
    border: "border-info/30",
    badge: "bg-info/10 text-info border-info/30",
  },
  muted: {
    text: "text-muted-foreground",
    bg: "bg-muted",
    border: "border-border",
    badge: "bg-muted text-muted-foreground border-border",
  },
  primary: {
    text: "text-primary",
    bg: "bg-primary/10",
    border: "border-primary/30",
    badge: "bg-primary/10 text-primary border-primary/30",
  },
};

export const severityTone: Record<Severity, TokenTone> = {
  [Severity.Critical]: "critical",
  [Severity.High]: "high",
  [Severity.Medium]: "medium",
  [Severity.Low]: "low",
  [Severity.Info]: "info",
};

export const priorityTone: Record<Priority, TokenTone> = {
  [Priority.Critical]: "critical",
  [Priority.High]: "high",
  [Priority.Medium]: "medium",
  [Priority.Low]: "muted",
};

export const riskTone: Record<RiskLevel, TokenTone> = {
  [RiskLevel.Critical]: "critical",
  [RiskLevel.High]: "high",
  [RiskLevel.Moderate]: "medium",
  [RiskLevel.Low]: "low",
  [RiskLevel.Negligible]: "muted",
};

export const executionStatusTone: Record<ExecutionStatus, TokenTone> = {
  [ExecutionStatus.Queued]: "muted",
  [ExecutionStatus.Starting]: "info",
  [ExecutionStatus.Running]: "info",
  [ExecutionStatus.Waiting]: "medium",
  [ExecutionStatus.Retrying]: "medium",
  [ExecutionStatus.Completed]: "success",
  [ExecutionStatus.Failed]: "critical",
  [ExecutionStatus.Cancelled]: "muted",
};

export const executionResultTone: Record<ExecutionResult, TokenTone> = {
  [ExecutionResult.Passed]: "success",
  [ExecutionResult.Failed]: "critical",
  [ExecutionResult.Blocked]: "high",
  [ExecutionResult.Skipped]: "muted",
  [ExecutionResult.Flaky]: "medium",
  [ExecutionResult.Running]: "info",
};

export const issueStatusTone: Record<IssueStatus, TokenTone> = {
  [IssueStatus.Open]: "high",
  [IssueStatus.Triaged]: "info",
  [IssueStatus.InProgress]: "primary",
  [IssueStatus.Resolved]: "success",
  [IssueStatus.Closed]: "muted",
  [IssueStatus.Reopened]: "critical",
  [IssueStatus.Ignored]: "muted",
};

export const approvalStatusTone: Record<ApprovalStatus, TokenTone> = {
  [ApprovalStatus.Draft]: "muted",
  [ApprovalStatus.Pending]: "medium",
  [ApprovalStatus.Approved]: "success",
  [ApprovalStatus.Rejected]: "critical",
  [ApprovalStatus.Expired]: "muted",
};

export const notificationTone: Record<NotificationType, TokenTone> = {
  [NotificationType.Info]: "info",
  [NotificationType.Success]: "success",
  [NotificationType.Warning]: "medium",
  [NotificationType.Error]: "critical",
  [NotificationType.Mention]: "primary",
  [NotificationType.Assignment]: "primary",
  [NotificationType.System]: "muted",
};

export function toneClasses(tone: TokenTone) {
  return toneStyles[tone];
}

/** Severity weight used for sorting and aggregate risk scoring. */
export function severityWeight(severity: Severity) {
  const weights: Record<Severity, number> = {
    [Severity.Critical]: 40,
    [Severity.High]: 20,
    [Severity.Medium]: 8,
    [Severity.Low]: 3,
    [Severity.Info]: 1,
  };
  return weights[severity];
}

export function compareSeverity(a: Severity, b: Severity) {
  return SEVERITY_ORDER.indexOf(a) - SEVERITY_ORDER.indexOf(b);
}

/** Deterministic 0-100 risk score derived from a severity histogram. */
export function calculateRiskScore(counts: Partial<Record<Severity, number>>) {
  const raw = SEVERITY_ORDER.reduce(
    (sum, severity) => sum + (counts[severity] ?? 0) * severityWeight(severity),
    0,
  );
  return Math.min(100, Math.round((raw / 200) * 100));
}

export function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 80) return RiskLevel.Critical;
  if (score >= 60) return RiskLevel.High;
  if (score >= 35) return RiskLevel.Moderate;
  if (score >= 15) return RiskLevel.Low;
  return RiskLevel.Negligible;
}

export function riskLevelFromFindings(counts: Partial<Record<Severity, number>>) {
  return riskLevelFromScore(calculateRiskScore(counts));
}
