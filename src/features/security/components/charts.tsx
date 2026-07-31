import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import type { Severity } from "@/shared/enums";
import type { TimeSeriesPoint } from "@/shared/types";

const axisProps = {
  stroke: "var(--color-muted-foreground)",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

const tooltipStyle = {
  backgroundColor: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: "8px",
  fontSize: "12px",
  color: "var(--color-popover-foreground)",
};

export const severityColor: Record<Severity, string> = {
  critical: "var(--color-critical)",
  high: "var(--color-high)",
  medium: "var(--color-medium)",
  low: "var(--color-low)",
  info: "var(--color-info)",
};

const fmtDate = (v: string) => v.slice(5).replace("-", "/");

export function ChartPanel({
  title,
  subtitle,
  actions,
  height = 240,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  height?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("panel flex flex-col p-4", className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="w-full" style={{ height }}>
        {children}
      </div>
    </section>
  );
}

/** Stacked severity trend over time. */
export function RiskTrendChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left: -22, right: 4, top: 4 }}>
        <defs>
          {(["critical", "high", "medium", "low"] as Severity[]).map((s) => (
            <linearGradient key={s} id={`grad-${s}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={severityColor[s]} stopOpacity={0.5} />
              <stop offset="100%" stopColor={severityColor[s]} stopOpacity={0.04} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} minTickGap={26} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" iconSize={7} />
        {(["low", "medium", "high", "critical"] as Severity[]).map((s) => (
          <Area
            key={s}
            type="monotone"
            dataKey={s}
            stackId="sev"
            stroke={severityColor[s]}
            fill={`url(#grad-${s})`}
            strokeWidth={1.6}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function RiskScoreChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left: -22, right: 4, top: 4 }}>
        <defs>
          <linearGradient id="grad-risk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.45} />
            <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} minTickGap={26} />
        <YAxis domain={[0, 100]} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="riskScore" stroke="var(--color-chart-1)" fill="url(#grad-risk)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CategoryBarChart({
  data,
  dataKey = "count",
  labelKey = "label",
  color = "var(--color-chart-2)",
  layout = "vertical",
}: {
  data: Record<string, string | number>[];
  dataKey?: string;
  labelKey?: string;
  color?: string;
  layout?: "vertical" | "horizontal";
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        layout={layout}
        margin={layout === "vertical" ? { left: 40, right: 12, top: 4 } : { left: -22, right: 4, top: 4 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={layout === "horizontal"} vertical={layout === "vertical"} />
        {layout === "vertical" ? (
          <>
            <XAxis type="number" {...axisProps} />
            <YAxis type="category" dataKey={labelKey} width={96} {...axisProps} />
          </>
        ) : (
          <>
            <XAxis dataKey={labelKey} {...axisProps} interval={0} />
            <YAxis {...axisProps} />
          </>
        )}
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)" }} />
        <Bar dataKey={dataKey} fill={color} radius={3} barSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CvssDistributionChart({ data }: { data: { bucket: string; count: number }[] }) {
  const colors = [severityColor.low, severityColor.medium, severityColor.high, severityColor.critical];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: -22, right: 4, top: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="bucket" {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)" }} />
        <Bar dataKey="count" radius={3} barSize={38}>
          {data.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CoverageRadarChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="var(--color-border)" />
        <PolarAngleAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
        <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9, fill: "var(--color-muted-foreground)" }} />
        <Tooltip contentStyle={tooltipStyle} />
        <Radar dataKey="value" stroke="var(--color-chart-1)" fill="var(--color-chart-1)" fillOpacity={0.25} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/** Compact horizontal severity distribution bar. */
export function SeverityBar({
  counts,
  className,
}: {
  counts: Partial<Record<Severity, number>>;
  className?: string;
}) {
  const order: Severity[] = ["critical", "high", "medium", "low", "info"];
  const total = order.reduce((a, s) => a + (counts[s] ?? 0), 0);
  if (!total) return <span className="text-xs text-muted-foreground">No findings</span>;
  return (
    <div className={cn("flex h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}>
      {order.map((s) => {
        const value = counts[s] ?? 0;
        if (!value) return null;
        return (
          <span
            key={s}
            title={`${s}: ${value}`}
            style={{ width: `${(value / total) * 100}%`, backgroundColor: severityColor[s] }}
          />
        );
      })}
    </div>
  );
}

export function SeverityCounts({ counts }: { counts: Partial<Record<Severity, number>> }) {
  const order: Severity[] = ["critical", "high", "medium", "low"];
  return (
    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
      {order.map((s) => (
        <span key={s} className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: severityColor[s] }} />
          {counts[s] ?? 0}
        </span>
      ))}
    </div>
  );
}
