import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MetricCard } from "@/services/types";

const intentRing: Record<NonNullable<MetricCard["intent"]>, string> = {
  default: "text-primary",
  success: "text-success",
  warning: "text-medium",
  danger: "text-critical",
};

function formatValue(metric: MetricCard) {
  switch (metric.unit) {
    case "percent":
      return `${metric.value.toFixed(1)}%`;
    case "ms":
      return `${metric.value}ms`;
    case "score":
      return `${metric.value}/100`;
    default:
      return metric.value.toLocaleString();
  }
}

export function StatCard({ metric, icon }: { metric: MetricCard; icon?: ReactNode }) {
  const TrendIcon =
    metric.trend === "up" ? ArrowUpRight : metric.trend === "down" ? ArrowDownRight : Minus;
  const positive = metric.intent === "danger" ? false : metric.intent !== "warning";

  return (
    <div className="panel group relative overflow-hidden p-4 transition-colors hover:border-ring/50">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {metric.label}
        </p>
        {icon && (
          <span className={cn("shrink-0", intentRing[metric.intent ?? "default"])}>{icon}</span>
        )}
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-foreground">
        {formatValue(metric)}
      </p>
      {metric.delta !== undefined && (
        <p
          className={cn(
            "mt-1.5 inline-flex items-center gap-1 text-xs font-medium",
            positive ? "text-success" : "text-critical",
          )}
        >
          <TrendIcon className="size-3.5" />
          {Math.abs(metric.delta)}
          <span className="text-muted-foreground">vs previous period</span>
        </p>
      )}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="panel h-[110px] animate-pulse p-4">
      <div className="h-3 w-24 rounded bg-muted" />
      <div className="mt-4 h-6 w-16 rounded bg-muted" />
      <div className="mt-3 h-3 w-28 rounded bg-muted" />
    </div>
  );
}
