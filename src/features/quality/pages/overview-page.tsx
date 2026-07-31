import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState, MetricCard, MetricCardSkeleton } from "@/shared/components";
import { ChartPanel } from "@/features/security/components/charts";
import { MonitoringLayout } from "@/shared/layouts";
import { relativeTime } from "@/shared/utils/format";
import { qualityOverviewQuery } from "../queries";
import { IssueTypeChart, QualityTrendChart, SeverityDistributionChart, TechDebtTrendChart } from "../components/charts";

const ranges = ["7d", "30d", "90d"] as const;

export function QualityOverviewPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>("30d");
  const query = useQuery(qualityOverviewQuery(range));
  const data = query.data;

  return (
    <MonitoringLayout
      title="Portfolio quality overview"
      description="Maintainability, coverage, duplication and technical debt trends across every analyzed project."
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
                aria-pressed={range === r}
              >
                {r}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => query.refetch()} aria-label="Refresh quality overview">
            <RefreshCw className={`size-3.5 ${query.isFetching ? "animate-spin" : ""}`} /> Refresh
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
            <ChartPanel title="Quality metrics trend" subtitle={`Maintainability, coverage, duplication & complexity · last ${range}`} height={280}>
              <QualityTrendChart data={data.trend} />
            </ChartPanel>
            <ChartPanel title="Technical debt" subtitle="Estimated remediation hours" height={280}>
              <TechDebtTrendChart data={data.trend} />
            </ChartPanel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartPanel title="Issue severity distribution" subtitle="Open and historical issues by severity" height={264}>
              <SeverityDistributionChart data={data.issuesBySeverity} />
            </ChartPanel>
            <ChartPanel title="Issues by rule type" subtitle="Code smells, bugs, duplication, complexity and more" height={264}>
              <IssueTypeChart data={data.issuesByType} />
            </ChartPanel>
          </div>

          <section className="panel p-4">
            <h2 className="text-sm font-semibold">Highest-risk files</h2>
            <p className="mb-3 text-xs text-muted-foreground">Ranked by open issues and cyclomatic complexity</p>
            <ul className="divide-y divide-border">
              {data.topHotspots.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[12px] text-foreground">{h.file}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {h.project} · updated {relativeTime(h.lastModifiedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 font-mono text-[11px] tabular-nums text-muted-foreground">
                    <span title="Issues">{h.issues} issues</span>
                    <span title="Complexity">cx {h.complexity}</span>
                    <span title="Coverage">{h.coverage}% cov</span>
                    <span
                      className={`grid size-6 place-items-center rounded-md border text-[11px] font-semibold ${
                        h.maintainabilityRating === "A" || h.maintainabilityRating === "B"
                          ? "border-success/30 bg-success/10 text-success"
                          : h.maintainabilityRating === "C"
                            ? "border-medium/30 bg-medium/10 text-medium"
                            : "border-critical/30 bg-critical/10 text-critical"
                      }`}
                    >
                      {h.maintainabilityRating}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </MonitoringLayout>
  );
}
