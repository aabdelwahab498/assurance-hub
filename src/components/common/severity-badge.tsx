import { cn } from "@/lib/utils";
import type { Severity } from "@/services/types";

const styles: Record<Severity, string> = {
  critical: "bg-critical/15 text-critical border-critical/30",
  high: "bg-high/15 text-high border-high/30",
  medium: "bg-medium/15 text-medium border-medium/40",
  low: "bg-low/15 text-low border-low/30",
};

export function SeverityBadge({
  severity,
  count,
  className,
}: {
  severity: Severity;
  count?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide",
        styles[severity],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {severity}
      {count !== undefined && <span className="tabular-nums">{count}</span>}
    </span>
  );
}

export function StatusDot({
  status,
}: {
  status: "operational" | "degraded" | "outage" | "passing" | "failing" | "running" | "unknown";
}) {
  const tone =
    status === "operational" || status === "passing"
      ? "bg-success"
      : status === "degraded" || status === "running"
        ? "bg-medium"
        : status === "outage" || status === "failing"
          ? "bg-critical"
          : "bg-muted-foreground";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", tone)} />
      <span className="text-xs capitalize text-muted-foreground">{status}</span>
    </span>
  );
}
