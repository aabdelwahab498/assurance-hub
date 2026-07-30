import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ComposedChart,
} from "recharts";
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  CircleSlash,
  Clock,
  Cpu,
  Gauge,
  ListOrdered,
  PlayCircle,
  Plus,
  Repeat,
  ShieldAlert,
  SkipForward,
  Timer,
  Wand2,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatCardSkeleton } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ErrorState } from "@/components/common/data-states";
import type { MetricCard } from "@/services/types";
import { automationOverviewQuery } from "../queries";
import { HealthDot, ResultPill, StatePill, TriggerPill } from "../components/pills";
import { formatDuration, formatSeconds, relativeTime } from "../lib/format";

const icons: Record<string, typeof Activity> = {
  running: PlayCircle,
  scheduled: CalendarClock,
  passed: CheckCircle2,
  failed: XCircle,
  blocked: ShieldAlert,
  skipped: SkipForward,
  "success-rate": Gauge,
  "avg-duration": Timer,
  flaky: Repeat,
  queue: ListOrdered,
};

const chartAxis = {
  stroke: "var(--color-border)",
  tick: { fill: "var(--color-muted-foreground)", fontSize: 11 },
  tickLine: false,
  axisLine: false,
};

const tooltipStyle = {
  contentStyle: {
    background: "var(--color-popover)",
    border: "1px solid var(--color-border)",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "var(--color-muted-foreground)" },
};

/** Metric values arrive already normalised; seconds render through the shared card. */
function toMetricCard(metric: {
  id: string;
  label: string;
  value: number;
  unit?: string;
  delta?: number;
  trend?: string;
  intent?: string;
}): MetricCard {
  const unit = metric.unit === "seconds" ? "count" : (metric.unit as MetricCard["unit"]);
  return {
    id: metric.id,
    label: metric.label,
    value: metric.value,
    unit,
    delta: metric.delta,
    trend: metric.trend as MetricCard["trend"],
    intent: metric.intent as MetricCard["intent"],
  };
}

export function AutomationDashboardPage() {
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const { data, isPending, isError, refetch } = useQuery(automationOverviewQuery(range));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automation Center"
        description="Live execution posture across suites, environments, browsers and device labs."
        actions={
          <>
            <div className="flex items-center rounded-md border border-border p-0.5">
              {(["7d", "30d", "90d"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
                    range === r
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/automation/ai-generator">
                <Wand2 className="size-3.5" /> Generate tests
              </Link>
            </Button>
            <Button
              size="sm"
              onClick={() =>
                toast.success("Execution requested", {
                  description: "Queued through executionService.start() — the runner grid picks it up.",
                })
              }
            >
              <PlayCircle className="size-3.5" /> New run
            </Button>
          </>
        }
      />

      {isError ? (
        <div className="panel">
          <ErrorState onRetry={() => refetch()} />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {isPending
              ? Array.from({ length: 10 }).map((_, i) => <StatCardSkeleton key={i} />)
              : data!.metrics.map((m) => {
                  const Icon = icons[m.id] ?? Activity;
                  if (m.unit === "seconds") {
                    return (
                      <div key={m.id} className="panel p-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            {m.label}
                          </p>
                          <Icon className="size-4 shrink-0 text-primary" />
                        </div>
                        <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-foreground">
                          {formatSeconds(m.value)}
                        </p>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {m.delta}% faster than the previous period
                        </p>
                      </div>
                    );
                  }
                  return <StatCard key={m.id} metric={toMetricCard(m)} icon={<Icon className="size-4" />} />;
                })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="panel p-4">
              <header className="mb-3">
                <h2 className="text-sm font-semibold text-foreground">Execution trend</h2>
                <p className="text-xs text-muted-foreground">Test results per day</p>
              </header>
              <div className="h-[240px]">
                {isPending ? (
                  <div className="size-full animate-pulse rounded bg-muted" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data!.executionTrend} barCategoryGap={2}>
                      <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="date" {...chartAxis} tickFormatter={(v: string) => v.slice(5)} minTickGap={24} />
                      <YAxis {...chartAxis} width={34} />
                      <Tooltip {...tooltipStyle} cursor={{ fill: "var(--color-muted)", opacity: 0.4 }} />
                      <Bar dataKey="passed" stackId="a" fill="var(--color-success)" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="failed" stackId="a" fill="var(--color-critical)" />
                      <Bar dataKey="skipped" stackId="a" fill="var(--color-muted-foreground)" radius={[2, 2, 0, 0]} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>

            <section className="panel p-4">
              <header className="mb-3">
                <h2 className="text-sm font-semibold text-foreground">Duration profile</h2>
                <p className="text-xs text-muted-foreground">Average vs p95 execution time</p>
              </header>
              <div className="h-[240px]">
                {isPending ? (
                  <div className="size-full animate-pulse rounded bg-muted" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data!.durationTrend}>
                      <defs>
                        <linearGradient id="avgFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="date" {...chartAxis} tickFormatter={(v: string) => v.slice(5)} minTickGap={24} />
                      <YAxis {...chartAxis} width={40} unit="s" />
                      <Tooltip {...tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="averageSeconds"
                        stroke="var(--color-chart-1)"
                        fill="url(#avgFill)"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="p95Seconds"
                        stroke="var(--color-chart-3)"
                        strokeWidth={2}
                        dot={false}
                        strokeDasharray="4 3"
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <section className="panel">
              <header className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold text-foreground">Recent runs</h2>
                <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                  <Link to="/automation/runs">View history</Link>
                </Button>
              </header>
              <div className="divide-y divide-border">
                {isPending
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-[62px] animate-pulse bg-muted/30" />
                    ))
                  : data!.recentRuns.map((run) => (
                      <Link
                        key={run.id}
                        to="/automation/runs/$runId"
                        params={{ runId: run.id }}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">#{run.number}</span>
                            <span className="truncate text-sm font-medium text-foreground">
                              {run.suiteName}
                            </span>
                            <StatePill state={run.state} />
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {run.environmentName} · {run.browserLabel} · {run.branch} ·{" "}
                            {relativeTime(run.startedAt)}
                          </p>
                        </div>
                        <div className="hidden shrink-0 items-center gap-3 font-mono text-xs sm:flex">
                          <span className="text-success">{run.totals.passed}P</span>
                          <span className="text-critical">{run.totals.failed}F</span>
                          <span className="text-muted-foreground">{run.totals.skipped}S</span>
                          <span className="w-14 text-right text-muted-foreground">
                            {formatDuration(run.durationMs)}
                          </span>
                        </div>
                      </Link>
                    ))}
              </div>
            </section>

            <div className="space-y-4">
              <section className="panel">
                <header className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h2 className="text-sm font-semibold text-foreground">Execution queue</h2>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                    <Link to="/automation/queue">Manage</Link>
                  </Button>
                </header>
                <div className="divide-y divide-border">
                  {(data?.queue ?? []).slice(0, 5).map((q) => (
                    <div key={q.id} className="flex items-center gap-2 px-4 py-2.5">
                      <span className="grid size-6 shrink-0 place-items-center rounded border border-border font-mono text-[11px] text-muted-foreground">
                        {q.position}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-foreground">{q.suiteName}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {q.environmentName} · starts in ~{Math.round(q.estimatedStartInSeconds / 60)}m
                        </p>
                      </div>
                      <TriggerPill trigger={q.trigger} />
                    </div>
                  ))}
                  {!isPending && data!.queue.length === 0 && (
                    <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                      The queue is empty.
                    </p>
                  )}
                </div>
              </section>

              <section className="panel">
                <header className="border-b border-border px-4 py-3">
                  <h2 className="text-sm font-semibold text-foreground">Upcoming schedules</h2>
                </header>
                <div className="divide-y divide-border">
                  {(data?.upcomingSchedules ?? []).map((s) => (
                    <div key={s.id} className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
                          {s.name}
                        </p>
                        {s.lastResult && <ResultPill status={s.lastResult} />}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {s.humanCadence} · next {relativeTime(s.nextRunAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="panel">
              <header className="border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold text-foreground">Environment health</h2>
              </header>
              <div className="divide-y divide-border">
                {(data?.environments ?? []).map((env) => (
                  <div key={env.id} className="flex items-center gap-3 px-4 py-3">
                    <Cpu className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <HealthDot status={env.status} />
                        <p className="truncate text-[13px] font-medium text-foreground">{env.name}</p>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {env.latencyMs}ms
                        </span>
                      </div>
                      <Progress
                        value={(env.activeRuns / env.concurrencyLimit) * 100}
                        className="mt-2 h-1.5"
                      />
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {env.activeRuns}/{env.concurrencyLimit}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <header className="flex items-center gap-2 border-b border-border px-4 py-3">
                <CircleSlash className="size-4 text-medium" />
                <h2 className="text-sm font-semibold text-foreground">Flaky tests</h2>
              </header>
              <div className="divide-y divide-border">
                {(data?.flakyCases ?? []).map((f) => (
                  <div key={f.caseKey} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-foreground">{f.title}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {f.caseKey} · {f.runs} runs
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-medium">
                      {f.flakeRate.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Quick actions</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Create test suite", to: "/automation/suites", icon: Plus },
                { label: "Schedule a run", to: "/automation/schedules", icon: CalendarClock },
                { label: "Open execution queue", to: "/automation/queue", icon: ListOrdered },
                { label: "Review AI suggestions", to: "/automation/suggestions", icon: Clock },
              ].map((a) => (
                <Button key={a.label} variant="outline" className="justify-start" asChild>
                  <Link to={a.to}>
                    <a.icon className="size-3.5" /> {a.label}
                  </Link>
                </Button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
