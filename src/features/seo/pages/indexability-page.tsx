import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonitoringLayout } from "@/shared/layouts";
import {
  EnterpriseDataGrid,
  FilterBar,
  IssueExplorer,
  MetricCard,
  MetricCardSkeleton,
  PageState,
  ToneBadge,
} from "@/shared/components";
import type { IndexabilityRow, SeoIssue } from "@/services/seo/types";
import type { MetricCardModel } from "@/shared/types";
import { indexabilityQuery, seoIssuesQuery } from "../queries";
import { IssueRowActions } from "./issue-actions";

export function IndexabilityPage() {
  const [search, setSearch] = useState("");
  const [indexable, setIndexable] = useState("all");
  const [statusCode, setStatusCode] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedIssue, setSelectedIssue] = useState<SeoIssue | null>(null);

  const params = {
    page,
    pageSize: 15,
    search: search || undefined,
    filters: {
      ...(indexable !== "all" ? { indexable: indexable === "yes" } : {}),
      ...(statusCode !== "all" ? { statusCode: Number(statusCode) } : {}),
    },
  };

  const rowsQuery = useQuery(indexabilityQuery(params));
  const allRowsQuery = useQuery(indexabilityQuery({ page: 1, pageSize: 500 }));
  const issuesQuery = useQuery(seoIssuesQuery({ page: 1, pageSize: 50, filters: { category: "indexability" } }));

  const statusOptions = useMemo(() => {
    const set = new Set<number>();
    allRowsQuery.data?.items.forEach((r) => set.add(r.statusCode));
    return Array.from(set)
      .sort((a, b) => a - b)
      .map((s) => ({ label: String(s), value: String(s) }));
  }, [allRowsQuery.data]);

  const metrics: MetricCardModel[] | undefined = useMemo(() => {
    const rows = allRowsQuery.data?.items;
    if (!rows) return undefined;
    const indexableCount = rows.filter((r) => r.indexable).length;
    const inSitemap = rows.filter((r) => r.inSitemap).length;
    const errorStatus = rows.filter((r) => r.statusCode >= 400).length;
    return [
      { id: "idx-total", label: "URLs analyzed", value: rows.length, unit: "count" },
      { id: "idx-indexable", label: "Indexable", value: Math.round((indexableCount / rows.length) * 100), unit: "percent", intent: indexableCount / rows.length >= 0.8 ? "success" : "warning" },
      { id: "idx-sitemap", label: "In sitemap", value: Math.round((inSitemap / rows.length) * 100), unit: "percent" },
      { id: "idx-errors", label: "Error status codes", value: errorStatus, unit: "count", intent: errorStatus > 0 ? "danger" : "success" },
    ];
  }, [allRowsQuery.data]);

  return (
    <MonitoringLayout
      title="Indexability"
      description="Which URLs search engines can crawl and index, with robots directives, canonicals and sitemap presence."
      actions={
        <Button variant="outline" size="sm" onClick={() => { rowsQuery.refetch(); issuesQuery.refetch(); }}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
      metrics={
        !metrics
          ? Array.from({ length: 4 }, (_, i) => <MetricCardSkeleton key={i} />)
          : metrics.map((m) => <MetricCard key={m.id} metric={m} />)
      }
    >
      <div className="panel overflow-hidden">
        <EnterpriseDataGrid<IndexabilityRow>
          columns={[
            { id: "url", header: "URL", cell: (r) => <span className="font-mono text-xs">{r.url}</span> },
            { id: "statusCode", header: "Status", align: "right", cell: (r) => <span className="font-mono text-xs">{r.statusCode}</span> },
            {
              id: "indexable",
              header: "Indexable",
              cell: (r) => <ToneBadge tone={r.indexable ? "success" : "critical"}>{r.indexable ? "Yes" : "No"}</ToneBadge>,
            },
            { id: "robots", header: "Robots directive", cell: (r) => <span className="font-mono text-[11px]">{r.robots}</span>, hideBelow: "md" },
            { id: "canonical", header: "Canonical", cell: (r) => <span className="truncate font-mono text-[11px]">{r.canonical}</span>, hideBelow: "lg" },
            { id: "reason", header: "Reason", cell: (r) => <span className="text-xs text-muted-foreground">{r.reason}</span>, hideBelow: "lg" },
            {
              id: "inSitemap",
              header: "In sitemap",
              cell: (r) => <ToneBadge tone={r.inSitemap ? "success" : "medium"}>{r.inSitemap ? "Yes" : "No"}</ToneBadge>,
            },
          ]}
          rows={rowsQuery.data?.items}
          rowKey={(r) => r.id}
          isLoading={rowsQuery.isLoading}
          isError={rowsQuery.isError}
          onRetry={() => rowsQuery.refetch()}
          emptyTitle="No URLs match these filters"
          search={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search by URL or reason…"
          filterBar={
            <FilterBar
              items={[
                {
                  id: "indexable",
                  label: "Indexable",
                  value: indexable,
                  options: [
                    { label: "Indexable", value: "yes" },
                    { label: "Not indexable", value: "no" },
                  ],
                  onChange: (v) => { setIndexable(v); setPage(1); },
                },
                { id: "statusCode", label: "Status code", value: statusCode, options: statusOptions, onChange: (v) => { setStatusCode(v); setPage(1); } },
              ]}
              onReset={() => { setIndexable("all"); setStatusCode("all"); setPage(1); }}
            />
          }
          page={page}
          pageSize={15}
          total={rowsQuery.data?.total ?? 0}
          onPageChange={setPage}
        />
      </div>

      <div className="panel mt-4 space-y-3 p-4">
        <p className="text-sm font-medium">Indexability findings</p>
        <PageState
          isLoading={issuesQuery.isLoading}
          isError={issuesQuery.isError}
          onRetry={() => issuesQuery.refetch()}
          isEmpty={(issuesQuery.data?.items.length ?? 0) === 0}
          emptyDescription="No indexability findings were detected in the latest crawl."
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <IssueExplorer
              issues={issuesQuery.data?.items ?? []}
              selectedId={selectedIssue?.id}
              onSelect={setSelectedIssue}
            />
            <div>
              {selectedIssue ? (
                <div className="rounded-lg border border-border p-3.5">
                  <p className="text-sm font-medium">{selectedIssue.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{selectedIssue.description}</p>
                  <p className="mt-2 truncate font-mono text-[11px] text-muted-foreground">{selectedIssue.url}</p>
                  <p className="mt-2 text-xs">{selectedIssue.recommendation}</p>
                  <div className="mt-3">
                    <IssueRowActions issue={selectedIssue} />
                  </div>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  Select a finding to review evidence and take action.
                </p>
              )}
            </div>
          </div>
        </PageState>
      </div>
    </MonitoringLayout>
  );
}
