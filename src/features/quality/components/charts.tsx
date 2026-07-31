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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Severity } from "@/shared/enums";
import type { QualityRuleType, QualityTrendPoint } from "@/services/quality/types";
import { severityColor } from "@/features/security/components/charts";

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

export const ruleTypeColor: Record<QualityRuleType, string> = {
  "code-smell": "var(--color-chart-1)",
  bug: "var(--color-critical)",
  vulnerability: "var(--color-high)",
  duplication: "var(--color-chart-2)",
  complexity: "var(--color-medium)",
  "dead-code": "var(--color-muted-foreground)",
};

export function QualityTrendChart({ data }: { data: QualityTrendPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} minTickGap={26} {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="maintainability" stroke="var(--color-success)" strokeWidth={2} dot={false} name="Maintainability" />
        <Line type="monotone" dataKey="coverage" stroke="var(--color-chart-1)" strokeWidth={2} dot={false} name="Coverage %" />
        <Line type="monotone" dataKey="duplication" stroke="var(--color-medium)" strokeWidth={2} dot={false} name="Duplication %" />
        <Line type="monotone" dataKey="complexity" stroke="var(--color-critical)" strokeWidth={1.5} dot={false} name="Complexity" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function TechDebtTrendChart({ data }: { data: QualityTrendPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="debtFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.4} />
            <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={fmtDate} minTickGap={26} {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="techDebtHours" stroke="var(--color-chart-2)" fill="url(#debtFill)" strokeWidth={2} name="Tech debt (hrs)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SeverityDistributionChart({ data }: { data: { severity: Severity; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="severity" {...axisProps} />
        <YAxis {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)", opacity: 0.35 }} />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={36}>
          {data.map((entry) => (
            <Cell key={entry.severity} fill={severityColor[entry.severity]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function IssueTypeChart({ data }: { data: { type: QualityRuleType; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" {...axisProps} />
        <YAxis type="category" dataKey="type" width={92} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)", opacity: 0.35 }} />
        <Bar dataKey="count" radius={[0, 4, 4, 0]}>
          {data.map((entry) => (
            <Cell key={entry.type} fill={ruleTypeColor[entry.type]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
