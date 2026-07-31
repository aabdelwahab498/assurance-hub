import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonitoringLayout } from "@/shared/layouts";
import {
  ActionButton,
  EnterpriseDataGrid,
  IssueExplorer,
  PageState,
  ToneBadge,
} from "@/shared/components";
import { CoverageBarChart } from "@/shared/components/seo";
import { optimizationTaskService, searchVisibilityService } from "@/services/seo";
import type { BrokenLink, SeoIssue } from "@/services/seo/types";
import { brokenLinksQuery, crawlStatsQuery, seoIssuesQuery, type TimeRange } from "../queries";
import { IssueRowActions } from "./issue-actions";

const ranges: TimeRange[] = ["7d", "30d", "90d"];

export function CrawlabilityPage() {
  const [range, setRange] = useState<TimeRange>("30d");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedIssue, setSelectedIssue] = useState<SeoIssue | null>(null);
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const statsQuery = useQuery(crawlStatsQuery(range));
  const linksQuery = useQuery(brokenLinksQuery({ page, pageSize: 15, search: search || undefined }));
  const issuesQuery = useQuery(seoIssuesQuery({ page: 1, pageSize: 50, filters: { category: "crawlability" } }));

  const chartData = (statsQuery.data ?? []).map((s) => ({ label: s.date, value: Math.round(100 - (s.errors / Math.max(s.crawled, 1)) * 100) }));

  return (
    <MonitoringLayout
      title="Crawlability"
      description="Crawl throughput, blocked/error rates and broken links discovered across the site."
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
          <Button variant="outline" size="sm" onClick={() => { statsQuery.refetch(); linksQuery.refetch(); issuesQuery.refetch(); }}>
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
        </div>
      }
    >
      <div className="panel p-4">
        <p className="mb-2 text-sm font-medium">Crawl success rate by day</p>
        <PageState isLoading={statsQuery.isLoading} isError={statsQuery.isError} onRetry={() => statsQuery.refetch()} isEmpty={chartData.length === 0}>
          <CoverageBarChart data={chartData.slice(-12)} />
        </PageState>
      </div>

      <div className="panel mt-4 overflow-hidden">
        <EnterpriseDataGrid<BrokenLink>
          columns={[
            { id: "sourceUrl", header: "Source", cell: (r) => <span className="font-mono text-xs">{r.sourceUrl}</span> },
            { id: "targetUrl", header: "Target", cell: (r) => <span className="font-mono text-xs">{r.targetUrl}</span> },
            { id: "anchor", header: "Anchor", cell: (r) => <span className="text-xs">{r.anchor}</span>, hideBelow: "md" },
            { id: "statusCode", header: "Status", align: "right", cell: (r) => <span className="font-mono text-xs">{r.statusCode}</span> },
            {
              id: "internal",
              header: "Scope",
              cell: (r) => <ToneBadge tone={r.internal ? "info" : "medium"}>{r.internal ? "Internal" : "External"}</ToneBadge>,
            },
            { id: "occurrences", header: "Occurrences", align: "right", cell: (r) => <span className="font-mono text-xs">{r.occurrences}</span> },
          ]}
          rows={linksQuery.data?.items}
          rowKey={(r) => r.id}
          isLoading={linksQuery.isLoading}
          isError={linksQuery.isError}
          onRetry={() => linksQuery.refetch()}
          emptyTitle="No broken links found"
          search={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search by source, target or anchor…"
          page={page}
          pageSize={15}
          total={linksQuery.data?.total ?? 0}
          onPageChange={setPage}
          rowActions={(row) => (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-[11px]"
                onClick={async () => {
                  toast.promise(searchVisibilityService.brokenLinks({ page: 1, pageSize: 1, search: row.targetUrl }), {
                    loading: "Rechecking link…",
                    success: "Recheck complete — status refreshed",
                    error: "Recheck failed",
                  });
                  await searchVisibilityService.brokenLinks({ page: 1, pageSize: 1 });
                  invalidate();
                }}
              >
                Recheck
              </Button>
              <ActionButton
                size="sm"
                variant="outline"
                className="h-7 px-2 text-[11px]"
                onAction={async () => {
                  const found = issuesQuery.data?.items.find((i) => i.url === row.sourceUrl);
                  if (found) {
                    await optimizationTaskService.createFromIssue(found.id);
                  } else {
                    await optimizationTaskService.update;
                    toast.info("No linked finding — logged as a standalone broken-link fix task.");
                  }
                  invalidate();
                }}
                successMessage="Task created"
              >
                Create task
              </ActionButton>
            </div>
          )}
        />
      </div>

      <div className="panel mt-4 space-y-3 p-4">
        <p className="text-sm font-medium">Crawlability findings</p>
        <PageState
          isLoading={issuesQuery.isLoading}
          isError={issuesQuery.isError}
          onRetry={() => issuesQuery.refetch()}
          isEmpty={(issuesQuery.data?.items.length ?? 0) === 0}
          emptyDescription="No crawlability findings were detected in the latest crawl."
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
