import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { formatDuration, relativeTime } from "@/shared/utils/format";
import { executionStatusTone, toneStyles, type TokenTone } from "@/shared/utils/mappings";
import type { ExecutionStatus } from "@/shared/enums";

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  timestamp?: string;
  tone?: TokenTone;
  icon?: ReactNode;
}

export function Timeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  return (
    <ol className={cn("relative space-y-4 pl-5", className)}>
      <span className="absolute left-[7px] top-1 bottom-1 w-px bg-border" aria-hidden />
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            className={cn(
              "absolute -left-5 top-1 grid size-3.5 place-items-center rounded-full border bg-background",
              toneStyles[item.tone ?? "muted"].border,
              toneStyles[item.tone ?? "muted"].text,
            )}
          >
            {item.icon ?? <span className="size-1.5 rounded-full bg-current" />}
          </span>
          <p className="text-sm font-medium text-foreground">{item.title}</p>
          {item.description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
          )}
          {item.timestamp && (
            <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              {relativeTime(item.timestamp)}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

export interface ProgressStage {
  id: string;
  label: string;
  state: "done" | "active" | "pending" | "failed";
}

export function ProgressTimeline({ stages, className }: { stages: ProgressStage[]; className?: string }) {
  const tone: Record<ProgressStage["state"], TokenTone> = {
    done: "success",
    active: "info",
    pending: "muted",
    failed: "critical",
  };
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {stages.map((stage, index) => (
        <div key={stage.id} className="flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider",
              toneStyles[tone[stage.state]].badge,
              stage.state === "active" && "animate-pulse",
            )}
          >
            {stage.label}
          </span>
          {index < stages.length - 1 && <span className="h-px w-3 bg-border" aria-hidden />}
        </div>
      ))}
    </div>
  );
}

export function ProgressRing({
  value,
  size = 64,
  strokeWidth = 6,
  label,
  tone = "primary",
  className,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  tone?: TokenTone;
  className?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={label ?? `${clamped}%`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-border"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-[stroke-dashoffset] duration-500", toneStyles[tone].text)}
          stroke="currentColor"
        />
      </svg>
      <span className="absolute text-xs font-semibold tabular-nums">{Math.round(clamped)}%</span>
    </div>
  );
}

export function ExecutionProgress({
  status,
  completed,
  total,
  elapsedMs,
  className,
}: {
  status: ExecutionStatus;
  completed: number;
  total: number;
  elapsedMs?: number;
  className?: string;
}) {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  const tone = executionStatusTone[status];
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-xs">
        <span className={cn("font-medium capitalize", toneStyles[tone].text)}>{status}</span>
        <span className="font-mono tabular-nums text-muted-foreground">
          {completed}/{total}
          {elapsedMs !== undefined && ` · ${formatDuration(elapsedMs)}`}
        </span>
      </div>
      <Progress value={percent} className="h-1.5" />
    </div>
  );
}
