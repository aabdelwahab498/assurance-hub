import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MonitoringLayout } from "@/shared/layouts";
import {
  EnterpriseDataGrid,
  FilterBar,
  IssueExplorer,
  PageState,
  ToneBadge,
} from "@/shared/components";
import type { InternalLinkNode, SeoIssue } from "@/services/seo/types";
import { internalLinksQuery, seoIssuesQuery } from "../queries";
import { IssueRowActions } from "./issue-actions";

export function LinkingPage() {
  const [search, setSearch] = useState("");
  const [cluster, setCluster] = useState("all");
  const [orphan, setOrphan] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedIssue, setSelectedIssue] = useState<SeoIssue | null>(null);

  const params = {
    page,
    pageSize: 15,
    search: search || undefined,
    filters: {
      ...(cluster !== "all" ? { cluster } : {}),
      ...(orphan !== "all" ? { orphan: orphan === "orphan" } : {}),
    },
  };

  const linksQuery = useQuery(internalLinksQuery(params));
  const issuesQuery = useQuery(seoIssuesQuery({ page: 1, pageSize: 50, filters: { category: "linking" } }));

  const clusterOptions = useMemo(() => {
    const set = new Set<string>();
    linksQuery.data?.items.forEach((n) => set.add(n.cluster));
    return Array.from(set).map((c) => ({ label: c, value: c }));
  }, [linksQuery.data]);

  const clusterSummary = useMemo(() => {
    const rows = linksQuery.data?.items ?? [];
    const byCluster = new Map<string, { nodes: number; orphans: number; inbound: number; outbound: number }>();
    rows.forEach((row) => {
      const entry = byCluster.get(row.cluster) ?? { nodes: 0, orphans: 0, inbound: 0, outbound: 0 };
      entry.nodes += 1;
      entry.orphans += row.orphan ? 1 : 0;
      entry.inbound += row.inbound;
      entry.outbound += row.outbound;
      byCluster.set(row.cluster, entry);
    });
    return Array.from(byCluster.entries());
  }, [linksQuery.data]);

  return (
    <MonitoringLayout
      title="Internal Linking"
      description="Link graph health across clusters — inbound/outbound distribution, crawl depth and orphaned pages."
      actions={
        <Button variant="outline" size="sm" onClick={() => { linksQuery.refetch(); issuesQuery.refetch(); }}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="panel overflow-hidden">
          <EnterpriseDataGrid<InternalLinkNode>
            columns={[
              { id: "url", header: "URL", cell: (r) => <span className="font-mono text-xs">{r.url}</span> },
              { id: "cluster", header: "Cluster", cell: (r) => <Badge variant="outline" className="text-[10px]">{r.cluster}</Badge> },
              { id: "depth", header: "Depth", align: "right", cell: (r) => <span className="font-mono text-xs">{r.depth}</span> },
              { id: "inbound", header: "Inbound", align: "right", cell: (r) => <span className="font-mono text-xs">{r.inbound}</span> },
              { id: "outbound", header: "Outbound", align: "right", cell: (r) => <span className="font-mono text-xs">{r.outbound}</span> },
              { id: "authority", header: "Authority", align: "right", cell: (r) => <span className="font-mono text-xs">{r.authority}</span> },
              {
                id: "orphan",
                header: "Status",
                cell: (r) => (
                  <ToneBadge tone={r.orphan ? "critical" : "success"}>{r.orphan ? "Orphan" : "Linked"}</ToneBadge>
                ),
              },
            ]}
            rows={linksQuery.data?.items}
            rowKey={(r) => r.id}
            isLoading={linksQuery.isLoading}
            isError={linksQuery.isError}
            onRetry={() => linksQuery.refetch()}
            emptyTitle="No pages match these filters"
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search by URL or cluster…"
            filterBar={
              <FilterBar
                items={[
                  { id: "cluster", label: "Cluster", value: cluster, options: clusterOptions, onChange: (v) => { setCluster(v); setPage(1); } },
                  {
                    id: "orphan",
                    label: "Orphan",
                    value: orphan,
                    options: [
                      { label: "Orphaned", value: "orphan" },
                      { label: "Linked", value: "linked" },
                    ],
                    onChange: (v) => { setOrphan(v); setPage(1); },
                  },
                ]}
                onReset={() => { setCluster("all"); setOrphan("all"); setPage(1); }}
              />
            }
            page={page}
            pageSize={15}
            total={linksQuery.data?.total ?? 0}
            onPageChange={setPage}
          />
        </div>

        <div className="panel space-y-3 p-4">
          <p className="text-sm font-medium">Cluster summary</p>
          <PageState isLoading={linksQuery.isLoading} isError={linksQuery.isError} onRetry={() => linksQuery.refetch()} isEmpty={clusterSummary.length === 0}>
            <ul className="space-y-2">
              {clusterSummary.map(([name, stats]) => (
                <li key={name} className="rounded-md border border-border p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{name}</span>
                    <Badge variant="outline" className="text-[10px]">{stats.nodes} pages</Badge>
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1 text-[11px] text-muted-foreground">
                    <span>In {stats.inbound}</span>
                    <span>Out {stats.outbound}</span>
                    <span className={stats.orphans > 0 ? "text-destructive" : undefined}>Orphans {stats.orphans}</span>
                  </div>
                </li>
              ))}
            </ul>
          </PageState>
        </div>
      </div>

      <div className="panel mt-4 space-y-3 p-4">
        <p className="text-sm font-medium">Linking findings</p>
        <PageState
          isLoading={issuesQuery.isLoading}
          isError={issuesQuery.isError}
          onRetry={() => issuesQuery.refetch()}
          isEmpty={(issuesQuery.data?.items.length ?? 0) === 0}
          emptyDescription="No internal-linking findings were detected in the latest crawl."
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <IssueExplorer
              issues={issuesQuery.data?.items ?? []}
              selectedId={selectedIssue?.id}
              onSelect={setSelectedIssue}
            />
            <div className="space-y-3">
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
