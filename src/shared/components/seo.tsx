/**
 * SEO & Digital Experience shared components.
 *
 * These are presentation-only primitives: they receive typed models from the
 * SEO service contracts and render them. No data fetching, no business logic.
 */
import { useMemo, type ReactNode } from "react";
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
import { ArrowDownRight, ArrowUpRight, Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ToneBadge } from "./badges";
import type { TokenTone } from "@/shared/utils/mappings";
import type {
  AccessibilityMatrixCell,
  AdvisorSuggestion,
  ContentAnalysis,
  OptimizationTask,
  SchemaCoverage,
  SchemaEntity,
  SeoIssue,
  TaskBoardColumn,
  WebVital,
} from "@/services/seo/types";
import type { TimeSeriesPoint } from "@/shared/types";

/* --------------------------------------------------------------- gauge */

export type ScoreTone = "success" | "medium" | "critical";

export function scoreTone(score: number): ScoreTone {
  return score >= 80 ? "success" : score >= 55 ? "medium" : "critical";
}

const toneStroke: Record<ScoreTone, string> = {
  success: "var(--chart-2)",
  medium: "var(--chart-4)",
  critical: "var(--destructive)",
};

export interface SeoScoreGaugeProps {
  score: number;
  label?: string;
  caption?: string;
  size?: number;
  delta?: number;
  className?: string;
}

/** Radial score gauge used across every SEO scoring surface. */
export function SeoScoreGauge({ score, label, caption, size = 148, delta, className }: SeoScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const tone = scoreTone(clamped);
  const radius = size / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          role="img"
          aria-label={`${label ?? "Score"}: ${clamped} out of 100`}
          className="-rotate-90"
        >
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={9} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={toneStroke[tone]}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-semibold tabular-nums">{clamped}</span>
          {typeof delta === "number" && (
            <span
              className={cn(
                "flex items-center gap-0.5 text-[11px] font-medium",
                delta > 0 ? "text-[var(--chart-2)]" : delta < 0 ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {delta > 0 ? <ArrowUpRight className="size-3" /> : delta < 0 ? <ArrowDownRight className="size-3" /> : <Minus className="size-3" />}
              {Math.abs(delta)}
            </span>
          )}
        </div>
      </div>
      {label && <p className="text-sm font-medium">{label}</p>}
      {caption && <p className="text-center text-xs text-muted-foreground">{caption}</p>}
    </div>
  );
}

/* --------------------------------------------------- optimization card */

export interface OptimizationCardProps {
  title: string;
  description?: string;
  category?: string;
  impact?: number;
  effortHours?: number;
  difficulty?: string;
  status?: ReactNode;
  actions?: ReactNode;
  onClick?: () => void;
  className?: string;
}

/** Compact opportunity/recommendation card with impact + effort economics. */
export function OptimizationCard({
  title,
  description,
  category,
  impact,
  effortHours,
  difficulty,
  status,
  actions,
  onClick,
  className,
}: OptimizationCardProps) {
  return (
    <div
      className={cn(
        "group rounded-lg border border-border bg-card p-3.5 transition-colors",
        onClick && "cursor-pointer hover:border-ring/50",
        className,
      )}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" || e.key === " ") && onClick() : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-medium">{title}</p>
          {description && <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>}
        </div>
        {status}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {category && <Badge variant="outline" className="text-[10px] capitalize">{category}</Badge>}
        {typeof impact === "number" && (
          <Badge variant="outline" className="text-[10px]">
            Impact <span className="ml-1 font-mono">{impact}</span>
          </Badge>
        )}
        {typeof effortHours === "number" && (
          <Badge variant="outline" className="text-[10px]">
            Effort <span className="ml-1 font-mono">{effortHours}h</span>
          </Badge>
        )}
        {difficulty && <Badge variant="outline" className="text-[10px] capitalize">{difficulty}</Badge>}
      </div>
      {actions && <div className="mt-3 flex flex-wrap gap-1.5">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------- issue explorer */

export interface IssueExplorerProps {
  issues: SeoIssue[];
  selectedId?: string;
  onSelect?: (issue: SeoIssue) => void;
  emptyMessage?: string;
  className?: string;
}

const severityTone: Record<string, TokenTone> = {
  critical: "critical",
  high: "high",
  medium: "medium",
  low: "low",
  info: "muted",
};

/** Dense list of SEO findings with severity, status and URL context. */
export function IssueExplorer({ issues, selectedId, onSelect, emptyMessage, className }: IssueExplorerProps) {
  if (issues.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        {emptyMessage ?? "No findings match the current filters."}
      </p>
    );
  }
  return (
    <ul className={cn("divide-y divide-border overflow-hidden rounded-lg border border-border", className)}>
      {issues.map((issue) => (
        <li key={issue.id}>
          <button
            type="button"
            onClick={() => onSelect?.(issue)}
            className={cn(
              "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/40",
              selectedId === issue.id && "bg-accent",
            )}
          >
            <ToneBadge tone={severityTone[issue.severity] ?? "muted"} className="mt-0.5 shrink-0 capitalize">
              {issue.severity}
            </ToneBadge>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{issue.title}</span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{issue.code}</span>
              </span>
              <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">{issue.url}</span>
            </span>
            <Badge variant="outline" className="shrink-0 text-[10px] capitalize">{issue.status}</Badge>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------- recommendation panel */

export interface RecommendationPanelProps {
  suggestion: AdvisorSuggestion;
  onAccept?: () => void;
  onReject?: () => void;
  onExplain?: () => void;
  onCreateTask?: () => void;
  busy?: boolean;
}

/** Before/after AI recommendation with accept, reject and hand-off actions. */
export function RecommendationPanel({
  suggestion,
  onAccept,
  onReject,
  onExplain,
  onCreateTask,
  busy,
}: RecommendationPanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="text-sm">{suggestion.title}</CardTitle>
            <CardDescription className="truncate font-mono text-[11px]">{suggestion.url}</CardDescription>
          </div>
          <ToneBadge tone={suggestion.status === "accepted" ? "success" : suggestion.status === "rejected" ? "critical" : "info"} className="capitalize">
            {suggestion.status}
          </ToneBadge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-md border border-border bg-muted/30 p-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Current</p>
            <p className="text-xs">{suggestion.current}</p>
          </div>
          <div className="rounded-md border border-[var(--chart-2)]/40 bg-[var(--chart-2)]/5 p-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Proposed</p>
            <p className="text-xs">{suggestion.proposed}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{suggestion.rationale}</p>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="text-[10px] capitalize">{suggestion.impact} impact</Badge>
          <Badge variant="outline" className="text-[10px] capitalize">{suggestion.difficulty}</Badge>
          <Badge variant="outline" className="text-[10px]">+{suggestion.estimatedSeoGain} score</Badge>
          <Badge variant="outline" className="text-[10px]">{suggestion.estimatedMinutes} min</Badge>
          <Badge variant="outline" className="text-[10px]">{suggestion.confidence}% confidence</Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {onAccept && (
            <Button size="sm" disabled={busy || suggestion.status === "accepted"} onClick={onAccept}>
              Accept
            </Button>
          )}
          {onReject && (
            <Button size="sm" variant="outline" disabled={busy || suggestion.status === "rejected"} onClick={onReject}>
              Reject
            </Button>
          )}
          {onExplain && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={onExplain}>
              Explain
            </Button>
          )}
          {onCreateTask && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={onCreateTask}>
              Create task
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* --------------------------------------------------------- schema viewer */

export function SchemaViewer({ entity }: { entity: SchemaEntity }) {
  const json = useMemo(() => JSON.stringify(entity.json, null, 2), [entity.json]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className="text-[10px]">{entity.customName ?? entity.type}</Badge>
        <ToneBadge tone={entity.valid ? "success" : "critical"}>{entity.valid ? "Valid" : "Invalid"}</ToneBadge>
        <Badge variant="outline" className="text-[10px]">Required {entity.requiredCoverage}%</Badge>
        <Badge variant="outline" className="text-[10px]">Recommended {entity.recommendedCoverage}%</Badge>
      </div>
      {entity.errors.length > 0 && (
        <ul className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {entity.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {entity.warnings.length > 0 && (
        <ul className="space-y-1 rounded-md border border-[var(--chart-4)]/40 bg-[var(--chart-4)]/5 p-2.5 text-xs">
          {entity.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <pre className="max-h-80 overflow-auto rounded-md border border-border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed">
        {json}
      </pre>
    </div>
  );
}

export function SchemaCoverageGrid({ coverage }: { coverage: SchemaCoverage[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {coverage.map((row) => (
        <div key={row.type} className="rounded-lg border border-border p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{row.type}</p>
            <ToneBadge tone={row.status === "complete" ? "success" : row.status === "partial" ? "medium" : "critical"} className="capitalize">
              {row.status}
            </ToneBadge>
          </div>
          <Progress value={row.coverage} className="mt-2 h-1.5" />
          <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
            {row.detected}/{row.expected} detected · {row.valid} valid
          </p>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------------------------- performance timeline */

export function PerformanceTimeline({ data, metric = "lcp" }: { data: TimeSeriesPoint[]; metric?: string }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="seo-perf" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
        <Area type="monotone" dataKey={metric} stroke="var(--chart-1)" fill="url(#seo-perf)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function WebVitalCard({ vital }: { vital: WebVital }) {
  const tone: TokenTone = vital.rating === "good" ? "success" : vital.rating === "needs-improvement" ? "medium" : "critical";
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{vital.name}</p>
        <ToneBadge tone={tone}>{vital.rating.replace("-", " ")}</ToneBadge>
      </div>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
        {vital.value}
        <span className="ml-1 text-xs font-normal text-muted-foreground">{vital.unit}</span>
      </p>
      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
        p75 {vital.p75} · budget {vital.budget}
      </p>
    </div>
  );
}

/* ------------------------------------------------- accessibility matrix */

export function AccessibilityMatrix({ cells }: { cells: AccessibilityMatrixCell[] }) {
  const icon = (status: AccessibilityMatrixCell["status"]) =>
    status === "pass" ? (
      <Check className="size-3.5 text-[var(--chart-2)]" />
    ) : status === "fail" ? (
      <X className="size-3.5 text-destructive" />
    ) : (
      <Minus className="size-3.5 text-muted-foreground" />
    );
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">WCAG success criteria coverage</caption>
        <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Criterion</th>
            <th scope="col" className="px-3 py-2 font-medium">Level</th>
            <th scope="col" className="px-3 py-2 font-medium">Status</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Violations</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {cells.map((cell) => (
            <tr key={cell.criterion} className="hover:bg-accent/30">
              <td className="px-3 py-2">
                <span className="font-mono text-[11px] text-muted-foreground">{cell.criterion}</span>{" "}
                <span className="text-[13px]">{cell.principle}</span>
              </td>
              <td className="px-3 py-2 text-xs">{cell.level}</td>
              <td className="px-3 py-2">
                <span className="flex items-center gap-1.5 text-xs capitalize">
                  {icon(cell.status)}
                  {cell.status}
                </span>
              </td>
              <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{cell.violations}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------ content scoring */

export function ContentScoreCard({ analysis, onOpen }: { analysis: ContentAnalysis; onOpen?: () => void }) {
  return (
    <div className="rounded-lg border border-border p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{analysis.title}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">{analysis.url}</p>
        </div>
        <ToneBadge tone={scoreTone(analysis.contentScore)}>{analysis.contentScore}</ToneBadge>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Words</dt>
          <dd className="font-mono tabular-nums">{analysis.wordCount}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Readability</dt>
          <dd className="font-mono tabular-nums">{analysis.readability.fleschKincaid}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Semantic</dt>
          <dd className="font-mono tabular-nums">{analysis.semanticCoverage}%</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Freshness</dt>
          <dd className="font-mono tabular-nums">{analysis.freshnessDays}d</dd>
        </div>
      </dl>
      {onOpen && (
        <Button size="sm" variant="ghost" className="mt-2.5 h-7 px-2 text-xs" onClick={onOpen}>
          Open analysis
        </Button>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- trend chart */

export function SeoTrendChart({
  data,
  series,
  height = 260,
}: {
  data: TimeSeriesPoint[];
  series: { key: string; label: string; color: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} domain={[0, 100]} />
        <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {series.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function IssueDistributionChart({
  data,
}: {
  data: { category: string; critical: number; high: number; medium: number; low: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="category" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="critical" stackId="a" fill="var(--destructive)" name="Critical" />
        <Bar dataKey="high" stackId="a" fill="var(--chart-5)" name="High" />
        <Bar dataKey="medium" stackId="a" fill="var(--chart-4)" name="Medium" />
        <Bar dataKey="low" stackId="a" fill="var(--chart-3)" name="Low" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CoverageBarChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 12, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="label" width={130} tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
          {data.map((row) => (
            <Cell key={row.label} fill={row.value >= 80 ? "var(--chart-2)" : row.value >= 55 ? "var(--chart-4)" : "var(--destructive)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------ task board */

export interface TaskBoardProps {
  columns: TaskBoardColumn[];
  onOpen?: (task: OptimizationTask) => void;
  onAdvance?: (task: OptimizationTask, status: OptimizationTask["status"]) => void;
}

const nextStatus: Record<string, OptimizationTask["status"] | undefined> = {
  backlog: "todo",
  todo: "in-progress",
  "in-progress": "in-review",
  "in-review": "done",
  blocked: "in-progress",
};

/** Kanban board over optimization tasks generated from SEO findings. */
export function TaskBoard({ columns, onOpen, onAdvance }: TaskBoardProps) {
  return (
    <div className="grid gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {columns.map((column) => (
        <section key={column.status} aria-label={column.label} className="rounded-lg border border-border bg-muted/20 p-2.5">
          <header className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold">{column.label}</p>
            <Badge variant="outline" className="font-mono text-[10px]">{column.tasks.length}</Badge>
          </header>
          <div className="space-y-2">
            {column.tasks.length === 0 && <p className="px-1 py-4 text-center text-[11px] text-muted-foreground">Empty</p>}
            {column.tasks.map((task) => {
              const advance = nextStatus[task.status];
              return (
                <article key={task.id} className="rounded-md border border-border bg-card p-2.5">
                  <button type="button" onClick={() => onOpen?.(task)} className="block w-full text-left">
                    <p className="line-clamp-2 text-xs font-medium">{task.title}</p>
                  </button>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <Badge variant="outline" className="text-[10px] capitalize">{task.priority}</Badge>
                    <Badge variant="outline" className="text-[10px] capitalize">{task.category}</Badge>
                  </div>
                  <Progress value={task.progress} className="mt-2 h-1" />
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="truncate text-[10px] text-muted-foreground">{task.ownerName ?? task.suggestedOwner}</span>
                    {advance && onAdvance && (
                      <Button size="sm" variant="ghost" className="h-6 px-1.5 text-[10px]" onClick={() => onAdvance(task, advance)}>
                        → {advance.replace("-", " ")}
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
