import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { TokenTone } from "@/shared/utils/mappings";
import {
  approvalStatusTone,
  executionResultTone,
  executionStatusTone,
  issueStatusTone,
  priorityTone,
  riskTone,
  severityTone,
  toneStyles,
} from "@/shared/utils/mappings";
import { titleCase } from "@/shared/utils/format";
import type {
  ApprovalStatus,
  ExecutionResult,
  ExecutionStatus,
  IssueStatus,
  Priority,
  RiskLevel,
  Severity,
} from "@/shared/enums";

const badgeBase =
  "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap";

export function ToneBadge({
  tone,
  children,
  className,
  icon,
}: {
  tone: TokenTone;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <span className={cn(badgeBase, toneStyles[tone].badge, className)}>
      {icon}
      {children}
    </span>
  );
}

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <ToneBadge tone={severityTone[severity]} className={className}>
      {severity}
    </ToneBadge>
  );
}

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  return (
    <ToneBadge tone={priorityTone[priority]} className={className}>
      {priority}
    </ToneBadge>
  );
}

export function RiskBadge({ risk, className }: { risk: RiskLevel; className?: string }) {
  return (
    <ToneBadge tone={riskTone[risk]} className={className}>
      {risk}
    </ToneBadge>
  );
}

export type StatusKind = "execution" | "result" | "issue" | "approval";

const statusToneMaps = {
  execution: executionStatusTone,
  result: executionResultTone,
  issue: issueStatusTone,
  approval: approvalStatusTone,
} as const;

export function StatusBadge({
  kind,
  status,
  className,
}: {
  kind: StatusKind;
  status: ExecutionStatus | ExecutionResult | IssueStatus | ApprovalStatus;
  className?: string;
}) {
  const map = statusToneMaps[kind] as Record<string, TokenTone>;
  return (
    <ToneBadge tone={map[status] ?? "muted"} className={className}>
      {titleCase(String(status))}
    </ToneBadge>
  );
}

export function StatusDot({
  tone,
  label,
  pulse,
  className,
}: {
  tone: TokenTone;
  label?: string;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs text-muted-foreground", className)}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          toneStyles[tone].text.replace("text-", "bg-"),
          pulse && "animate-pulse",
        )}
      />
      {label}
    </span>
  );
}
