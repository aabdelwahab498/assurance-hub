import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ManagementLayout } from "@/shared/layouts";
import { PageState, StatisticCard } from "@/shared/components";
import { SeoTrendChart } from "@/shared/components/seo";
import type { TrendSeries } from "@/services/seo/types";
import { crawlStatsQuery, seoTrendsQuery, type TimeRange } from "../queries";

type Metric = TrendSeries["metric"];

const allMetrics: { id: Metric; label: string; color: string }[] = [
  { id: "overall", label: "Overall", color: "var(--chart-1)" },
  { id: "technical", label: "Technical", color: "var(--chart-2)" },
  { id: "content", label: "Content", color: "var(--chart-3)" },
  { id: "performance", label: "Performance", color: "var(--chart-4)" },
  { id: "accessibility", label: "Accessibility", color: "var(--chart-5)" },
  { id: "schema", label: "Schema", color: "var(--chart-1)" },
  { id: "aiReadiness", label: "AI readiness", color: "var(--chart-2)" },
  { id: "issues", label: "Issues", color: "var(--destructive)" },
];

const ranges: TimeRange[] = ["7d", "30d", "90d"];

export function TrendsPage() {
  const [metrics, setMetrics] = useState<Metric[]>(["overall", "technical", "content"]);
  const [range, setRange] = useState<TimeRange>("30d");

  const trends = useQuery(seoTrendsQuery(metrics, range));
  const crawl = useQuery(crawlStatsQuery(range));

  const toggleMetric = (id: Metric) => {
    setMetrics((prev) => (prev.includes(id) ? (prev.length > 1 ? prev.filter((m) => m !== id) : prev) : [...prev, id]));
  };

  const chartData = useMemo(() => {
    const series = trends.data ?? [];
    if (series.length === 0) return [];
    const base = series[0].points.map((p) => ({ date: p.date } as Record<string, unknown>));
    series.forEach((s) => {
      s.points.forEach((p, i) => {
        base[i] = { ...base[i], [s.metric]: (p as Record<string, unknown>)[s.metric] ?? (p as Record<string, unknown>).overall };
      });
    });
    return base;
  }, [trends.data]);

  const deltaRows = useMemo(() => {
    return (trends.data ?? []).map((s) => {
      const first = s.points[0];
      const last = s.points[s.points.length - 1];
      const start = (first ? (first as Record<string, unknown>)[s.metric] ?? (first as Record<string, unknown>).overall : 0) as number;
      const end = (last ? (last as Record<string, unknown>)[s.metric] ?? (last as Record<string, unknown>).overall : 0) as number;
      return { metric: s.metric, start, end, delta: Math.round((end - start) * 10) / 10 };
    });
  }, [trends.data]);

  const totals = useMemo(() => {
    const stats = crawl.data ?? [];
    return stats.reduce(
      (acc, s) => ({
        crawled: acc.crawled + s.crawled,
        blocked: acc.blocked + s.blocked,
        errors: acc.errors + s.errors,
        avgResponseMs: acc.avgResponseMs + s.avgResponseMs,
      }),
      { crawled: 0, blocked: 0, errors: 0, avgResponseMs: 0 },
    );
  }, [crawl.data]);

  return (
    <ManagementLayout
      title="Historical Trends"
      description="Multi-metric score trends and crawl statistics across the selected time range."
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
          <Button variant="outline" size="sm" onClick={() => { trends.refetch(); crawl.refetch(); }}>
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
        </div>
      }
      toolbar={
        <div className="flex flex-wrap gap-1.5">
          {allMetrics.map((m) => (
            <Badge
              key={m.id}
              variant={metrics.includes(m.id) ? "default" : "outline"}
              className="cursor-pointer select-none text-[11px]"
              onClick={() => toggleMetric(m.id)}
            >
              {m.label}
            </Badge>
          ))}
        </div>
      }
    >
      <PageState isLoading={trends.isLoading} isError={trends.isError} error={trends.error} onRetry={() => trends.refetch()} isEmpty={chartData.length === 0}>
        <div className="space-y-4">
          <div className="panel p-4">
            <p className="mb-2 text-sm font-medium">Score trend</p>
            <SeoTrendChart
              data={chartData as never}
              series={allMetrics.filter((m) => metrics.includes(m.id)).map((m) => ({ key: m.id, label: m.label, color: m.color }))}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatisticCard label="Pages crawled" value={totals.crawled} hint={`over the last ${range}`} />
            <StatisticCard label="Blocked" value={totals.blocked} tone={totals.blocked > 0 ? "warning" : "default"} />
            <StatisticCard label="Errors" value={totals.errors} tone={totals.errors > 0 ? "danger" : "default"} />
            <StatisticCard label="Avg response" value={`${Math.round((totals.avgResponseMs / Math.max(1, (crawl.data ?? []).length)) || 0)}ms`} />
          </div>

          <div className="panel overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Metric</th>
                  <th className="px-3 py-2 text-right font-medium">Period start</th>
                  <th className="px-3 py-2 text-right font-medium">Period end</th>
                  <th className="px-3 py-2 text-right font-medium">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {deltaRows.map((row) => (
                  <tr key={row.metric} className="hover:bg-accent/30">
                    <td className="px-3 py-2 capitalize">{row.metric.replace(/([A-Z])/g, " $1")}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs">{row.start}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs">{row.end}</td>
                    <td className={`px-3 py-2 text-right font-mono text-xs ${row.delta > 0 ? "text-success" : row.delta < 0 ? "text-critical" : "text-muted-foreground"}`}>
                      {row.delta > 0 ? "+" : ""}{row.delta}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageState>
    </ManagementLayout>
  );
}
