import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Activity,
  Boxes,
  Bug,
  Download,
  FlaskConical,
  Gauge,
  Play,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Target,
  Timer,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatCard, StatCardSkeleton } from "@/components/common/stat-card";
import { ErrorState } from "@/components/common/data-states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusDot } from "@/components/common/severity-badge";
import { dashboardOverviewQuery } from "./queries";
import {
  ChartPanel,
  QualityTrendChart,
  ScanHistoryChart,
  TestExecutionChart,
  VulnerabilityTrendChart,
} from "./charts";

const metricIcons: Record<string, React.ReactNode> = {
  projects: <Boxes className="size-4" />,
  "active-scans": <Radar className="size-4" />,
  "automation-runs": <FlaskConical className="size-4" />,
  "security-scans": <ShieldCheck className="size-4" />,
  "failed-tests": <XCircle className="size-4" />,
  "critical-vulns": <ShieldAlert className="size-4" />,
  "quality-score": <Gauge className="size-4" />,
  "security-score": <ShieldCheck className="size-4" />,
  coverage: <Target className="size-4" />,
  performance: <Timer className="size-4" />,
};

const relative = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
};

export function DashboardPage() {
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const { data, isPending, isError, refetch, isFetching } = useQuery(dashboardOverviewQuery(range));

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      <PageHeader
        title="Executive Overview"
        description="Consolidated quality, automation and security posture across all connected repositories."
        actions={
          <>
            <Tabs value={range} onValueChange={(v) => setRange(v as typeof range)}>
              <TabsList className="h-9">
                <TabsTrigger value="7d">7d</TabsTrigger>
                <TabsTrigger value="30d">30d</TabsTrigger>
                <TabsTrigger value="90d">90d</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.success("Overview export queued", { description: "CSV will be available in Reports." })}
            >
              <Download className="size-3.5" /> Export
            </Button>
            <Button size="sm" onClick={() => toast.info("Scan requested", { description: "Select a project to start a scan." })}>
              <Play className="size-3.5" /> New scan
            </Button>
          </>
        }
      />

      {isError ? (
        <div className="panel">
          <ErrorState description="Dashboard metrics could not be loaded." onRetry={() => refetch()} />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {isPending
              ? Array.from({ length: 10 }).map((_, i) => <StatCardSkeleton key={i} />)
              : data.metrics.map((m) => (
                  <StatCard key={m.id} metric={m} icon={metricIcons[m.id]} />
                ))}
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            {isPending ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[286px]" />)
            ) : (
              <>
                <ChartPanel title="Scan history" subtitle="Security and quality scans per day">
                  <ScanHistoryChart data={data.scanHistory} />
                </ChartPanel>
                <ChartPanel title="Vulnerability trend" subtitle="Open findings by severity">
                  <VulnerabilityTrendChart data={data.vulnerabilityTrend} />
                </ChartPanel>
                <ChartPanel title="Test execution trend" subtitle="Automation results per day">
                  <TestExecutionChart data={data.testExecutionTrend} />
                </ChartPanel>
                <ChartPanel title="Quality trend" subtitle="Quality score vs coverage">
                  <QualityTrendChart data={data.qualityTrend} />
                </ChartPanel>
              </>
            )}
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <div className="panel lg:col-span-2">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">Recent activity</h2>
                <span className="text-xs text-muted-foreground">
                  {isFetching ? "Refreshing…" : "Live"}
                </span>
              </div>
              <ul className="divide-y divide-border">
                {isPending
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <li key={i} className="px-4 py-3">
                        <Skeleton className="h-4 w-2/3" />
                      </li>
                    ))
                  : data.activities.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
                          <Activity className="size-3.5" />
                        </span>
                        <p className="min-w-0 flex-1 truncate text-sm text-foreground">
                          <span className="font-medium">{a.actor}</span>{" "}
                          <span className="text-muted-foreground">{a.action}</span>{" "}
                          <span className="font-medium">{a.target}</span>
                        </p>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {relative(a.createdAt)}
                        </span>
                      </li>
                    ))}
              </ul>
            </div>

            <div className="space-y-4">
              <div className="panel p-4">
                <h2 className="text-sm font-semibold">Quick actions</h2>
                <div className="mt-3 grid gap-2">
                  <Button variant="outline" size="sm" className="justify-start" asChild>
                    <Link to="/projects">
                      <Boxes className="size-3.5" /> Connect a repository
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="justify-start"
                    onClick={() => toast.info("Security scan queued")}
                  >
                    <ShieldCheck className="size-3.5" /> Run security scan
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="justify-start"
                    onClick={() => toast.info("Regression suite scheduled")}
                  >
                    <FlaskConical className="size-3.5" /> Schedule regression suite
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="justify-start"
                    onClick={() => toast.info("Triage view arrives in Volume 3")}
                  >
                    <Bug className="size-3.5" /> Triage critical findings
                  </Button>
                </div>
              </div>

              <div className="panel p-4">
                <h2 className="text-sm font-semibold">System health</h2>
                <ul className="mt-3 space-y-2.5">
                  {isPending
                    ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-5" />)
                    : data.health.map((h) => (
                        <li key={h.id} className="flex items-center justify-between gap-3">
                          <span className="min-w-0 truncate text-sm">{h.name}</span>
                          <span className="flex shrink-0 items-center gap-3">
                            <span className="font-mono text-xs text-muted-foreground">
                              {h.uptime}%
                            </span>
                            <StatusDot status={h.status} />
                          </span>
                        </li>
                      ))}
                </ul>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
