import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonitoringLayout } from "@/shared/layouts";
import { MetricCard, MetricCardSkeleton, PageState, ToneBadge } from "@/shared/components";
import { OptimizationCard, SeoScoreGauge, SeoTrendChart, PerformanceTimeline, IssueDistributionChart } from "@/shared/components/seo";
import type { SeoCategory } from "@/services/seo/types";
import { seoOverviewQuery, type TimeRange } from "../queries";

const ranges: TimeRange[] = ["7d", "30d", "90d"];

const categoryPath: Record<SeoCategory, string> = {
  technical: "/seo/technical",
  content: "/seo/content",
  performance: "/seo/performance",
  accessibility: "/seo/accessibility",
  schema: "/seo/schema",
  indexability: "/seo/indexability",
  crawlability: "/seo/crawlability",
  linking: "/seo/linking",
  media: "/seo/media",
  "ai-readiness": "/seo/ai-readiness",
  visibility: "/seo/visibility",
};

export function OverviewPage() {
  const [range, setRange] = useState<TimeRange>("30d");
  const query = useQuery(seoOverviewQuery(range));
  const queryClient = useQueryClient();
  const data = query.data;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  return (
    <MonitoringLayout
      title="SEO & Digital Experience Overview"
      description="Executive summary across technical health, content, performance, accessibility and AI search readiness."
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
            <Link to="/seo/audits">
              Go to audits <ArrowRight className="size-3.5" />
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
      <PageState isLoading={query.isLoading} isError={query.isError} error={query.error} onRetry={() => query.refetch()} isEmpty={!data}>
        {data && (
          <div className="space-y-4">
            {data.metrics.length > 8 && (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {data.metrics.slice(8).map((m) => (
                  <MetricCard key={m.id} metric={m} />
                ))}
              </div>
            )}

            <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
              <div className="panel flex flex-col items-center justify-center gap-3 p-5">
                <SeoScoreGauge score={data.scores.overall} label="Overall SEO score" size={168} />
                <div className="grid w-full grid-cols-2 gap-2 text-center text-xs text-muted-foreground">
                  <div>Technical {data.scores.technical}</div>
                  <div>Content {data.scores.content}</div>
                  <div>Performance {data.scores.performance}</div>
                  <div>Accessibility {data.scores.accessibility}</div>
                  <div>Schema {data.scores.schema}</div>
                  <div>AI readiness {data.scores.aiReadiness}</div>
                </div>
              </div>
              <div className="panel p-4">
                <p className="mb-2 text-sm font-medium">SEO trend</p>
                <SeoTrendChart
                  data={data.seoTrend}
                  series={[
                    { key: "overall", label: "Overall", color: "var(--chart-1)" },
                    { key: "technical", label: "Technical", color: "var(--chart-2)" },
                    { key: "content", label: "Content", color: "var(--chart-3)" },
                  ]}
                />
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <div className="panel p-4">
                <p className="mb-2 text-sm font-medium">Performance trend</p>
                <PerformanceTimeline data={data.performanceTrend} metric="overall" />
              </div>
              <div className="panel p-4">
                <p className="mb-2 text-sm font-medium">Issue distribution by category</p>
                <IssueDistributionChart data={data.issueDistribution} />
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="panel p-4">
                <p className="mb-3 text-sm font-medium">Top opportunities</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {data.topOpportunities.map((opp) => (
                    <OptimizationCard
                      key={opp.id}
                      title={opp.title}
                      category={opp.category}
                      impact={opp.estimatedGain}
                      difficulty={opp.difficulty}
                      description={`Affects ${opp.affectedPages} page${opp.affectedPages === 1 ? "" : "s"} · ${opp.impact} impact`}
                      actions={
                        <Button size="sm" variant="outline" asChild>
                          <Link to={categoryPath[opp.category] ?? "/seo/audits"}>
                            Open in {opp.category.replace("-", " ")}
                          </Link>
                        </Button>
                      }
                    />
                  ))}
                  {data.topOpportunities.length === 0 && (
                    <p className="text-sm text-muted-foreground">No open opportunities right now.</p>
                  )}
                </div>
              </div>

              <div className="panel space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Latest audit</p>
                  <ToneBadge tone={data.latestAudit.status === "completed" ? "success" : "info"} className="capitalize">
                    {data.latestAudit.status}
                  </ToneBadge>
                </div>
                <p className="truncate text-sm">{data.latestAudit.name}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">{data.latestAudit.targetUrl}</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>Pages {data.latestAudit.pagesCrawled}/{data.latestAudit.pagesTotal}</div>
                  <div>Overall score {data.latestAudit.scores.overall}</div>
                </div>
                <Button asChild size="sm" variant="outline" className="w-full" onClick={invalidate}>
                  <Link to="/seo/audits">
                    View all audits <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </PageState>
    </MonitoringLayout>
  );
}
