import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, FileBarChart, ListChecks, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonitoringLayout } from "@/shared/layouts";
import { MetricCard, MetricCardSkeleton, PageState, SeverityBadge, ToneBadge } from "@/shared/components";

import { ChartPanel, NameValueBarChart, NameValuePieChart, TimeSeriesAreaChart, TimeSeriesLineChart } from "../components/charts";
import { remediationOverviewQuery, remediationRoadmapQuery } from "../queries";
import { remediationReportService } from "@/services/remediation";
import { RemediationReportKind } from "@/services/remediation/types";
import { ExportFormat } from "@/shared/enums";
import { downloadBlob } from "@/shared/utils/file";

type Range = "7d" | "30d" | "90d";
const ranges: Range[] = ["7d", "30d", "90d"];

export function OverviewPage() {
  const [range, setRange] = useState<Range>("30d");
  const queryClient = useQueryClient();
  const overview = useQuery(remediationOverviewQuery(range));
  const roadmap = useQuery(remediationRoadmapQuery());
  const data = overview.data;

  const generateReport = () => {
    toast.promise(
      remediationReportService.generate(RemediationReportKind.Executive, ExportFormat.Pdf).then((report) => {
        void queryClient.invalidateQueries({ queryKey: ["remediation", "reports"] });
        return report;
      }),
      {
        loading: "Generating executive report…",
        success: (report) => `${report.title} is ready in Reports.`,
        error: "Could not generate the report.",
      },
    );
  };

  return (
    <MonitoringLayout
      title="AI Remediation Center"
      description="Unified overview of every AI-detected finding, fix velocity and verification health across modules."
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
          <Button variant="outline" size="sm" onClick={() => overview.refetch()}>
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={generateReport}>
            <FileBarChart className="size-3.5" /> Generate report
          </Button>
          <Button asChild size="sm">
            <Link to="/remediation/findings">
              Open findings <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      }
      metrics={
        overview.isLoading
          ? Array.from({ length: 9 }, (_, i) => <MetricCardSkeleton key={i} />)
          : data?.cards.map((c) => <MetricCard key={c.id} metric={c} />)
      }
    >
      <PageState
        isLoading={overview.isLoading}
        isError={overview.isError}
        error={overview.error}
        onRetry={() => overview.refetch()}
        isEmpty={!data}
      >
        {data && (
          <div className="space-y-4">
            <div className="grid gap-4 xl:grid-cols-2">
              <ChartPanel title="Issues by category" subtitle="Findings grouped by category across every module">
                <NameValueBarChart data={data.issuesByCategory} />
              </ChartPanel>
              <ChartPanel title="Issues by severity" subtitle="Severity distribution of open findings">
                <NameValuePieChart data={data.issuesBySeverity} />
              </ChartPanel>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <ChartPanel title="Verification status" subtitle="Outcome of the most recent verification runs">
                <NameValuePieChart data={data.verificationStatus} />
              </ChartPanel>
              <ChartPanel title="Risk distribution" subtitle="Findings grouped by overall risk level">
                <NameValueBarChart data={data.riskDistribution} color="var(--color-critical)" />
              </ChartPanel>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <ChartPanel title="Fix progress" subtitle="Fixes proposed vs. applied over time">
                <TimeSeriesAreaChart data={data.fixProgress} dataKey="value" />
              </ChartPanel>
              <ChartPanel title="Developer productivity" subtitle="Findings resolved per developer over time">
                <TimeSeriesLineChart data={data.developerProductivity} dataKey="value" color="var(--color-chart-4)" />
              </ChartPanel>
            </div>

            <section className="panel p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Top priority roadmap</h2>
                  <p className="text-xs text-muted-foreground">AI-sequenced remediation phases, highest priority first.</p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/remediation/roadmap">
                    <ListChecks className="size-3.5" /> Full roadmap
                  </Link>
                </Button>
              </div>
              <PageState isLoading={roadmap.isLoading} isError={roadmap.isError} onRetry={() => roadmap.refetch()} isEmpty={!roadmap.data?.length}>
                <div className="space-y-2">
                  {roadmap.data?.slice(0, 5).map((phase) => (
                    <div
                      key={phase.id}
                      className="flex items-center gap-3 rounded-md border border-border px-3 py-2.5"
                    >
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold">
                        {phase.order}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">{phase.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{phase.rationale}</p>
                      </div>
                      <SeverityBadge severity={phase.severity} />
                      <ToneBadge tone="muted">{phase.findingCount} findings</ToneBadge>
                      <Button asChild size="sm" variant="ghost" className="h-7 text-xs">
                        <Link to="/remediation/fix">
                          Fix it <ArrowRight className="size-3.5" />
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              </PageState>
            </section>
          </div>
        )}
      </PageState>
    </MonitoringLayout>
  );
}
