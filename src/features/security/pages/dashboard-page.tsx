import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, RefreshCw, ScanSearch, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ErrorState,
  MetricCard,
  MetricCardSkeleton,
  SeverityBadge,
  Timeline,
} from "@/shared/components";
import { MonitoringLayout } from "@/shared/layouts";
import { formatDateTime, relativeTime } from "@/shared/utils/format";
import { severityTone } from "@/shared/utils/mappings";
import { securityOverviewQuery } from "../queries";
import {
  CategoryBarChart,
  ChartPanel,
  CvssDistributionChart,
  RiskScoreChart,
  RiskTrendChart,
  SeverityBar,
  SeverityCounts,
} from "../components/charts";

const ranges = ["7d", "30d", "90d"] as const;

export function SecurityDashboardPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>("30d");
  const query = useQuery(securityOverviewQuery(range));
  const data = query.data;

  return (
    <MonitoringLayout
      title="Security Operations Center"
      description="Live posture across every application, API, cloud and container surface under assurance."
      actions={
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-border p-0.5">
            {ranges.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  range === r ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
          <Button asChild size="sm">
            <Link to="/security/scans">
              <ScanSearch className="size-3.5" /> New scan
            </Link>
          </Button>
        </div>
      }
      metrics={
        query.isLoading
          ? Array.from({ length: 8 }, (_, i) => <MetricCardSkeleton key={i} />)
          : data?.metrics.map((m) => <MetricCard key={m.id} metric={m} />)
      }
    >
      {query.isError && <ErrorState onRetry={() => query.refetch()} />}

      {data && (
        <>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <ChartPanel
              title="Findings by severity over time"
              subtitle={`Stacked open findings · last ${range}`}
              height={264}
            >
              <RiskTrendChart data={data.riskTrend} />
            </ChartPanel>
            <ChartPanel title="Composite risk score" subtitle="Lower is better" height={264}>
              <RiskScoreChart data={data.riskTrend} />
            </ChartPanel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartPanel title="OWASP Top 10 distribution" subtitle="Findings mapped to 2021 categories" height={280}>
              <CategoryBarChart data={data.owaspCategories} labelKey="category" />
            </ChartPanel>
            <ChartPanel title="CVSS severity distribution" subtitle="Base score buckets" height={280}>
              <CvssDistributionChart data={data.cvssDistribution} />
            </ChartPanel>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="panel p-4">
              <h2 className="text-sm font-semibold">Top vulnerable projects</h2>
              <p className="mb-3 text-xs text-muted-foreground">Weighted by severity of open findings</p>
              <ul className="space-y-3">
                {data.topVulnerableProjects.map((p) => (
                  <li key={p.projectId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-[13px] font-medium">{p.projectName}</span>
                      <SeverityCounts counts={p.findings} />
                    </div>
                    <SeverityBar counts={p.findings} />
                    <Progress value={Math.min(100, p.score / 2)} className="h-1" />
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel p-4">
              <div className="mb-3 flex items-center gap-2">
                <ShieldAlert className="size-4 text-critical" />
                <h2 className="text-sm font-semibold">Recent critical activity</h2>
              </div>
              <Timeline
                items={data.timeline.map((t) => ({
                  id: t.id,
                  title: t.title,
                  description: t.detail,
                  timestamp: relativeTime(t.at),
                  tone: severityTone[t.severity],
                  icon: <span className="size-1.5 rounded-full bg-current" />,
                }))}
              />
            </section>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <section className="panel p-4">
              <div className="mb-3 flex items-center gap-2">
                <Activity className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">Security activity feed</h2>
              </div>
              <ul className="divide-y divide-border">
                {data.activities.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="truncate">
                      <span className="font-medium text-foreground">{a.actor}</span>{" "}
                      <span className="text-muted-foreground">{a.action}</span>{" "}
                      <span className="font-mono text-foreground">{a.target}</span>
                    </span>
                    <span className="shrink-0 text-muted-foreground">{relativeTime(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel p-4">
              <h2 className="text-sm font-semibold">Latest critical &amp; high findings</h2>
              <p className="mb-3 text-xs text-muted-foreground">
                Last assessment completed {formatDateTime(data.lastScanAt)}
              </p>
              <ul className="divide-y divide-border">
                {data.timeline.slice(0, 6).map((t) => (
                  <li key={t.id} className="flex items-start gap-3 py-2">
                    <SeverityBadge severity={t.severity} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{t.title}</p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">{t.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" size="sm" className="mt-3 w-full">
                <Link to="/security/vulnerabilities">Open vulnerability explorer</Link>
              </Button>
            </section>
          </div>
        </>
      )}
    </MonitoringLayout>
  );
}
