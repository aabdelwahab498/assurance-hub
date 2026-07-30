import type { ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber, formatDelta, relativeTime } from "@/shared/utils/format";
import type { MetricCardModel, Activity } from "@/shared/types";

function renderValue(metric: MetricCardModel) {
  switch (metric.unit) {
    case "percent":
      return `${metric.value}%`;
    case "ms":
      return `${formatCompactNumber(metric.value)}ms`;
    case "score":
      return `${metric.value}/100`;
    default:
      return formatCompactNumber(metric.value);
  }
}

const intentText = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-medium",
  danger: "text-critical",
} as const;

export function MetricCard({
  metric,
  icon,
  footer,
  className,
}: {
  metric: MetricCardModel;
  icon?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const positive = (metric.delta ?? 0) >= 0;
  return (
    <div className={cn("panel p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{metric.label}</p>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <p className={cn("mt-2 text-2xl font-semibold tabular-nums", intentText[metric.intent ?? "default"])}>
        {renderValue(metric)}
      </p>
      {metric.delta !== undefined && (
        <p
          className={cn(
            "mt-1 flex items-center gap-1 text-xs",
            positive ? "text-success" : "text-critical",
          )}
        >
          {positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
          {formatDelta(metric.delta)}
          {metric.helpText && <span className="text-muted-foreground">· {metric.helpText}</span>}
        </p>
      )}
      {footer && <div className="mt-3 border-t border-border pt-3">{footer}</div>}
    </div>
  );
}

export function MetricCardSkeleton() {
  return (
    <div className="panel space-y-3 p-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-16" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

/** Compact statistic used inside panels and inspector rails. */
export function StatisticCard({
  label,
  value,
  hint,
  tone = "default",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: keyof typeof intentText;
  className?: string;
}) {
  return (
    <div className={cn("rounded-md border border-border bg-card px-3 py-2.5", className)}>
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className={cn("mt-1 text-lg font-semibold tabular-nums", intentText[tone])}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ActivityCard({
  activity,
  icon,
  className,
}: {
  activity: Activity;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start gap-3 px-3 py-2.5", className)}>
      <div className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-foreground">
          <span className="font-medium">{activity.actor}</span>{" "}
          <span className="text-muted-foreground">{activity.action}</span>{" "}
          <span className="font-medium">{activity.target}</span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{relativeTime(activity.createdAt)}</p>
      </div>
    </div>
  );
}
