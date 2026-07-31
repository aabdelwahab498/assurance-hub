import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Info, Plus, Radar, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ActionButton,
  ConfirmationDialog,
  DataGrid,
  PageState,
  ToneBadge,
} from "@/shared/components";
import type { DataGridColumn } from "@/shared/components";
import { CoverageBarChart } from "@/shared/components/seo";
import { competitorService, optimizationTaskService, seoIssueService } from "@/services/seo";
import type { Competitor } from "@/services/seo/types";
import type { QueryParams } from "@/shared/types";
import { ManagementLayout } from "@/shared/layouts";
import { competitorComparisonQuery, competitorsQuery } from "../queries";

export function CompetitorsPage() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [removeId, setRemoveId] = useState<string | null>(null);

  const params: QueryParams = useMemo(() => ({ page, pageSize: 10, search: search || undefined }), [page, search]);
  const list = useQuery(competitorsQuery(params));
  const comparison = useQuery(competitorComparisonQuery(selected));

  const add = useMutation({
    mutationFn: () => competitorService.add({ name, domain }),
    onSuccess: () => {
      invalidate();
      setAddOpen(false);
      setName("");
      setDomain("");
      toast.success("Competitor added");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to add competitor"),
  });

  const track = useMutation({
    mutationFn: ({ id, tracked }: { id: string; tracked: boolean }) => competitorService.track(id, tracked),
    onSuccess: () => {
      invalidate();
      toast.success("Tracking preference updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to update tracking"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => competitorService.remove(id),
    onSuccess: (_r, id) => {
      invalidate();
      setSelected((prev) => prev.filter((s) => s !== id));
      setRemoveId(null);
      toast.success("Competitor removed");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to remove competitor"),
  });

  const createTaskFromGap = async (label: string, category: string, recommendation: string) => {
    try {
      const matches = await seoIssueService.list({ pageSize: 1, filters: { category, status: "open" } });
      const source = matches.items[0];
      if (!source) {
        toast.error(`No open finding in the "${category}" category to hand off yet.`);
        return;
      }
      const created = await optimizationTaskService.createFromIssue(source.id, {
        title: `Close competitive gap: ${label}`,
        description: recommendation,
      });
      invalidate();
      toast.success(`Task created: ${created.title}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create task");
    }
  };

  const columns: DataGridColumn<Competitor>[] = [
    { id: "name", header: "Competitor", cell: (c) => <span className="text-sm font-medium">{c.name}</span> },
    { id: "domain", header: "Domain", cell: (c) => <span className="font-mono text-xs text-muted-foreground">{c.domain}</span> },
    { id: "overall", header: "Overall score", cell: (c) => <span className="font-mono text-xs">{c.scores.overall}</span> },
    { id: "keyword", header: "Keyword coverage", cell: (c) => <span className="font-mono text-xs">{c.keywordCoverage}%</span> },
    { id: "content", header: "Content depth", cell: (c) => <span className="font-mono text-xs">{c.contentDepth}</span> },
    { id: "source", header: "Source", cell: (c) => <span className="text-xs capitalize">{c.dataSource.replace("-", " ")}</span> },
    {
      id: "tracked",
      header: "Tracked",
      cell: (c) => (
        <Switch
          checked={c.tracked}
          onCheckedChange={(checked) => track.mutate({ id: c.id, tracked: checked })}
          aria-label={`Track ${c.name}`}
        />
      ),
    },
  ];

  return (
    <ManagementLayout
      title="Competitor Analysis"
      description="Benchmark SEO health, performance, accessibility and content depth against tracked competitors."
      actions={
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="size-3.5" /> Add competitor
        </Button>
      }
    >
      <DataGrid
        columns={columns}
        rows={list.data?.items}
        rowKey={(c) => c.id}
        isLoading={list.isLoading}
        isError={list.isError}
        onRetry={() => list.refetch()}
        emptyTitle="No competitors tracked yet"
        emptyDescription="Add a competitor domain to start comparing SEO performance."
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search competitors…"
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        rowActions={(c) => (
          <ActionButton
            size="sm"
            variant="ghost"
            confirm={{ title: "Remove competitor", description: `Remove ${c.name} from tracking?`, destructive: true }}
            onAction={() => remove.mutateAsync(c.id)}
          >
            <Trash2 className="size-3.5" />
          </ActionButton>
        )}
        page={page}
        pageSize={params.pageSize}
        total={list.data?.total}
        onPageChange={setPage}
      />

      {selected.length > 0 && (
        <div className="panel space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Radar className="size-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Side-by-side comparison</h3>
          </div>

          <PageState
            isLoading={comparison.isLoading}
            isError={comparison.isError}
            error={comparison.error}
            onRetry={() => comparison.refetch()}
            isEmpty={!comparison.data}
          >
            {comparison.data && (
              <div className="space-y-5">
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      SEO score comparison
                    </p>
                    <CoverageBarChart
                      data={[
                        { label: `Us (${comparison.data.us.domain})`, value: comparison.data.us.scores.overall },
                        ...comparison.data.them.map((c) => ({ label: c.name, value: c.scores.overall })),
                      ]}
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Keyword coverage
                    </p>
                    <CoverageBarChart
                      data={[
                        { label: `Us (${comparison.data.us.domain})`, value: comparison.data.us.keywordCoverage },
                        ...comparison.data.them.map((c) => ({ label: c.name, value: c.keywordCoverage })),
                      ]}
                    />
                  </div>
                </div>

                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Metric</th>
                        <th className="px-3 py-2 font-medium">Us</th>
                        {comparison.data.them.map((c) => (
                          <th key={c.id} className="px-3 py-2 font-medium">{c.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      <tr>
                        <td className="px-3 py-2 text-muted-foreground">Performance</td>
                        <td className="px-3 py-2 font-mono">{comparison.data.us.scores.performance}</td>
                        {comparison.data.them.map((c) => (
                          <td key={c.id} className="px-3 py-2 font-mono">{c.scores.performance}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-muted-foreground">Accessibility</td>
                        <td className="px-3 py-2 font-mono">{comparison.data.us.scores.accessibility}</td>
                        {comparison.data.them.map((c) => (
                          <td key={c.id} className="px-3 py-2 font-mono">{c.scores.accessibility}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-muted-foreground">Schema types</td>
                        <td className="px-3 py-2 text-xs">{comparison.data.us.schemaTypes.join(", ") || "—"}</td>
                        {comparison.data.them.map((c) => (
                          <td key={c.id} className="px-3 py-2 text-xs">{c.schemaTypes.join(", ") || "—"}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-muted-foreground">Content depth</td>
                        <td className="px-3 py-2 font-mono">—</td>
                        {comparison.data.them.map((c) => (
                          <td key={c.id} className="px-3 py-2 font-mono">{c.contentDepth}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {comparison.data.requiresBackend && (
                  <div className="flex gap-3 rounded-lg border border-[var(--chart-4)]/40 bg-[var(--chart-4)]/5 p-4">
                    <Info className="mt-0.5 size-4 shrink-0 text-[var(--chart-4)]" />
                    <div className="space-y-1.5">
                      <p className="text-sm font-medium">Deeper competitive intelligence requires a connected provider</p>
                      <p className="text-xs text-muted-foreground">{comparison.data.integrationNote}</p>
                      <p className="text-xs text-muted-foreground">
                        Connecting a live search-data provider (e.g. rank tracking, backlink and SERP APIs) will
                        unlock real-time keyword rankings, backlink profiles and share-of-voice trends alongside
                        the metrics already tracked here.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Gaps &amp; recommendations</p>
                  <ul className="space-y-2">
                    {comparison.data.gaps.map((gap) => (
                      <li key={gap.label} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{gap.label}</p>
                            <ToneBadge tone="muted" className="capitalize">{gap.category}</ToneBadge>
                            <ToneBadge tone={gap.delta < 0 ? "critical" : "success"}>{gap.delta > 0 ? "+" : ""}{gap.delta}</ToneBadge>
                          </div>
                          <p className="text-xs text-muted-foreground">{gap.recommendation}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => createTaskFromGap(gap.label, gap.category, gap.recommendation)}>
                          Create task
                        </Button>
                      </li>
                    ))}
                    {comparison.data.gaps.length === 0 && (
                      <p className="text-sm text-muted-foreground">No significant gaps detected.</p>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </PageState>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add competitor</DialogTitle>
            <DialogDescription>Track a competitor domain to include it in comparisons.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Corp" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Domain</label>
              <Input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="acme.com" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button disabled={!name || !domain || add.isPending} onClick={() => add.mutate()}>
              Add competitor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(removeId)}
        onOpenChange={(open) => { if (!open) setRemoveId(null); }}
        title="Remove competitor"
        destructive
        confirmLabel="Remove"
        onConfirm={() => { if (removeId) remove.mutate(removeId); }}
      />
    </ManagementLayout>
  );
}
