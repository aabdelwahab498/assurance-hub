import { cn } from "@/lib/utils";
import type {
  ExecutionState,
  ResultStatus,
  RunnerEngine,
  TestPriority,
  TriggerKind,
} from "@/services/automation/types";
import { resultLabels, runnerLabels, stateLabels, triggerLabels } from "../lib/format";

const base =
  "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider";

const resultStyles: Record<ResultStatus, string> = {
  passed: "border-success/30 bg-success/12 text-success",
  failed: "border-critical/30 bg-critical/12 text-critical",
  blocked: "border-high/30 bg-high/12 text-high",
  skipped: "border-border bg-muted text-muted-foreground",
  flaky: "border-medium/40 bg-medium/12 text-medium",
  running: "border-info/30 bg-info/12 text-info",
};

const stateStyles: Record<ExecutionState, string> = {
  queued: "border-border bg-muted text-muted-foreground",
  starting: "border-info/30 bg-info/12 text-info",
  running: "border-info/30 bg-info/12 text-info",
  waiting: "border-medium/40 bg-medium/12 text-medium",
  retrying: "border-high/30 bg-high/12 text-high",
  completed: "border-success/30 bg-success/12 text-success",
  failed: "border-critical/30 bg-critical/12 text-critical",
  cancelled: "border-border bg-muted text-muted-foreground",
};

const priorityStyles: Record<TestPriority, string> = {
  critical: "border-critical/30 bg-critical/12 text-critical",
  high: "border-high/30 bg-high/12 text-high",
  medium: "border-medium/40 bg-medium/12 text-medium",
  low: "border-low/30 bg-low/12 text-low",
};

export function ResultPill({ status, className }: { status: ResultStatus; className?: string }) {
  return <span className={cn(base, resultStyles[status], className)}>{resultLabels[status]}</span>;
}

export function StatePill({ state, className }: { state: ExecutionState; className?: string }) {
  const live = state === "running" || state === "retrying" || state === "starting";
  return (
    <span className={cn(base, stateStyles[state], className)}>
      {live && (
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-70" />
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
      )}
      {stateLabels[state]}
    </span>
  );
}

export function PriorityPill({ priority }: { priority: TestPriority }) {
  return <span className={cn(base, priorityStyles[priority])}>{priority}</span>;
}

export function RunnerPill({ runner }: { runner: RunnerEngine }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
      {runnerLabels[runner]}
    </span>
  );
}

export function TriggerPill({ trigger }: { trigger: TriggerKind }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
      {triggerLabels[trigger]}
    </span>
  );
}

export function HealthDot({ status }: { status: "healthy" | "degraded" | "offline" | "available" | "busy" }) {
  const tone =
    status === "healthy" || status === "available"
      ? "bg-success"
      : status === "degraded" || status === "busy"
        ? "bg-medium"
        : "bg-critical";
  return <span className={cn("inline-block size-1.5 shrink-0 rounded-full", tone)} />;
}
