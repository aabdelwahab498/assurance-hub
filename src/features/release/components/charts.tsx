import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RiskLevel } from "@/shared/enums";
import type { DimensionScore } from "@/services/release/types";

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

const fmtDate = (v: string) => v.slice(5).replace("-", "/");

export const riskLevelColor: Record<RiskLevel, string> = {
  critical: "var(--color-critical)",
  high: "var(--color-high)",
  moderate: "var(--color-medium)",
  low: "var(--color-low)",
  negligible: "var(--color-success)",
};

export function ReadinessTrendChart({
  data,
}: {
  data: { date: string; readiness: number; risk?: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} />
        <YAxis domain={[0, 100]} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area
          type="monotone"
          dataKey="readiness"
          stroke="var(--color-primary)"
          fill="url(#readinessFill)"
          strokeWidth={2}
          name="Readiness"
        />
        <Line type="monotone" dataKey="risk" stroke="var(--color-critical)" strokeWidth={1.5} dot={false} name="Risk" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ReleaseOutcomeChart({
  data,
}: {
  data: { date: string; released: number; blocked: number; rolledBack: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="released" stackId="a" fill="var(--color-success)" name="Released" />
        <Bar dataKey="blocked" stackId="a" fill="var(--color-critical)" name="Blocked" />
        <Bar dataKey="rolledBack" stackId="a" fill="var(--color-medium)" name="Rolled back" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GateTrendChart({
  data,
}: {
  data: { date: string; passed: number; failed: number; overridden: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="passed" stroke="var(--color-success)" strokeWidth={2} dot={false} name="Passed" />
        <Line type="monotone" dataKey="failed" stroke="var(--color-critical)" strokeWidth={2} dot={false} name="Failed" />
        <Line type="monotone" dataKey="overridden" stroke="var(--color-info)" strokeWidth={2} dot={false} name="Overridden" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RiskDistributionChart({ data }: { data: { level: RiskLevel; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" {...axisProps} />
        <YAxis type="category" dataKey="level" width={78} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)", opacity: 0.35 }} />
        <Bar dataKey="count" radius={[0, 4, 4, 0]}>
          {data.map((entry) => (
            <Cell key={entry.level} fill={riskLevelColor[entry.level]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DimensionRadarChart({ dimensions }: { dimensions: DimensionScore[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={dimensions.map((d) => ({ label: d.label, score: d.score, threshold: d.threshold }))}>
        <PolarGrid stroke="var(--color-border)" />
        <PolarAngleAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
        <Tooltip contentStyle={tooltipStyle} />
        <Radar dataKey="threshold" stroke="var(--color-muted-foreground)" fill="transparent" name="Threshold" />
        <Radar
          dataKey="score"
          stroke="var(--color-primary)"
          fill="var(--color-primary)"
          fillOpacity={0.25}
          name="Score"
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
