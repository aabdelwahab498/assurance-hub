import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TimeSeriesPoint } from "@/services/types";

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

export function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel flex flex-col p-4">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="h-[220px] w-full">{children}</div>
    </section>
  );
}

export function ScanHistoryChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: -20, right: 4, top: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)" }} />
        <Bar dataKey="security" stackId="s" fill="var(--color-chart-1)" radius={[0, 0, 0, 0]} />
        <Bar dataKey="quality" stackId="s" fill="var(--color-chart-2)" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VulnerabilityTrendChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left: -20, right: 4, top: 4 }}>
        <defs>
          {["critical", "high", "medium"].map((key, i) => (
            <linearGradient key={key} id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-chart-${4 - i})`} stopOpacity={0.5} />
              <stop offset="100%" stopColor={`var(--color-chart-${4 - i})`} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area
          type="monotone"
          dataKey="medium"
          stackId="1"
          stroke="var(--color-chart-2)"
          fill="url(#grad-medium)"
        />
        <Area
          type="monotone"
          dataKey="high"
          stackId="1"
          stroke="var(--color-chart-3)"
          fill="url(#grad-high)"
        />
        <Area
          type="monotone"
          dataKey="critical"
          stackId="1"
          stroke="var(--color-chart-4)"
          fill="url(#grad-critical)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TestExecutionChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left: -20, right: 4, top: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="passed" stroke="var(--color-chart-2)" dot={false} strokeWidth={2} />
        <Line type="monotone" dataKey="failed" stroke="var(--color-chart-4)" dot={false} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function QualityTrendChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left: -20, right: 4, top: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} domain={[40, 100]} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="score" stroke="var(--color-chart-1)" dot={false} strokeWidth={2} />
        <Line
          type="monotone"
          dataKey="coverage"
          stroke="var(--color-chart-5)"
          dot={false}
          strokeWidth={2}
          strokeDasharray="4 4"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
