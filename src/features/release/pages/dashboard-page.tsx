import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Rocket, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState, MetricCard, MetricCardSkeleton } from "@/shared/components";
import { BlockingIssuesPanel, ReadinessGauge, ReleaseSummary, ScoreBreakdown } from "@/shared/components/release";
import { MonitoringLayout } from "@/shared/layouts";
import { ChartPanel } from "@/features/security/components/charts";
import {
  GateTrendChart,
  ReadinessTrendChart,
  ReleaseOutcomeChart,
  RiskDistributionChart,
} from "../components/charts";
import { readinessScoreQuery, releaseOverviewQuery } from "../queries";

const ranges = ["7d", "30d", "90d"] as const;

export function ReleaseDashboardPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>("30d");
  const query = useQuery(releaseOverviewQuery(range));
  const data = query.data;
  const score = useQuery({
    ...readinessScoreQuery(data?.activeAssessment.id ?? ""),
    enabled: Boolean(data?.activeAssessment.id),
  });

  return (
    <MonitoringLayout
      title="Release Readiness Center"
      description="The final approval gateway — every quality, security, performance and compliance signal in one verdict."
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
            <Link to="/release/gates">
              <ShieldCheck className="size-3.5" /> Review gates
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
          <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <div className="panel flex flex-col items-center justify-center gap-4 p-5">
              <ReadinessGauge
                value={score.data?.overall ?? data.activeAssessment.readinessScore}
                threshold={score.data?.threshold}
                verdict={score.data?.verdict}
              />
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link to="/release/score">
                  <Rocket className="size-3.5" /> Open score breakdown
                </Link>
              </Button>
            </div>
            <ChartPanel
              title="Readiness vs. risk"
              subtitle={`Composite readiness score · last ${range}`}
              height={280}
            >
              <ReadinessTrendChart data={data.readinessTrend} />
            </ChartPanel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartPanel title="Release outcomes" subtitle="Released, blocked and rolled back" height={240}>
              <ReleaseOutcomeChart data={data.historicalReleases} />
            </ChartPanel>
            <ChartPanel title="Gate outcomes" subtitle="Passed, failed and overridden gates" height={240}>
              <GateTrendChart data={data.gateTrend} />
            </ChartPanel>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <ReleaseSummary assessment={data.activeAssessment} score={score.data} />
            <ChartPanel title="Risk distribution" subtitle="Open risks by level" height={220}>
              <RiskDistributionChart data={data.riskDistribution} />
            </ChartPanel>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <BlockingIssuesPanel issues={data.blockingIssues} />
            {score.data && <ScoreBreakdown dimensions={score.data.dimensions} />}
          </div>
        </>
      )}
    </MonitoringLayout>
  );
}
