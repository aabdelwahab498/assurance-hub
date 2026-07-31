import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Bookmark, BookmarkCheck, Pause, Play, Plus, RotateCcw, StopCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ManagementLayout } from "@/shared/layouts";
import {
  ActionButton,
  ConfirmationDialog,
  DataGrid,
  FilterBar,
  FormShell,
  InspectorPanel,
  MasterDetail,
  PropertyPanel,
  TerminalViewer,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { formatDate, relativeTime } from "@/shared/utils/format";
import { seoAuditService } from "@/services/seo";
import type { AuditDraft, AuditStatus, SeoAudit, SeoCategory } from "@/services/seo/types";
import { seoCategories } from "@/services/seo/types";
import { seoAuditComparisonQuery, seoAuditLogsQuery, seoAuditPagesQuery, seoAuditsQuery } from "../queries";

const statusTone: Record<AuditStatus, "success" | "critical" | "info" | "medium" | "muted"> = {
  draft: "muted",
  queued: "info",
  running: "info",
  paused: "medium",
  completed: "success",
  failed: "critical",
  cancelled: "muted",
};

const scopes: SeoAudit["scope"][] = ["full-site", "section", "single-page", "sitemap"];

const draftSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  targetUrl: z.string().url("Enter a valid URL"),
  environment: z.string().min(1, "Environment is required"),
  scope: z.enum(["full-site", "section", "single-page", "sitemap"]),
  maxPages: z.coerce.number().int().min(1).max(5000),
  tags: z.string().optional(),
});
type DraftForm = z.infer<typeof draftSchema>;

export function AuditsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [environment, setEnvironment] = useState("all");
  const [scope, setScope] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SeoAudit | undefined>();
  const [tab, setTab] = useState("overview");
  const [baselineId, setBaselineId] = useState<string>("");
  const [candidateId, setCandidateId] = useState<string>("");

  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const params = {
    page,
    pageSize: 10,
    search,
    filters: {
      ...(status !== "all" ? { status } : {}),
      ...(environment !== "all" ? { environment } : {}),
      ...(scope !== "all" ? { scope } : {}),
    },
  };

  const list = useQuery(seoAuditsQuery(params));
  const allAudits = useQuery(seoAuditsQuery({ page: 1, pageSize: 100 }));
  const selected = allAudits.data?.items.find((a) => a.id === selectedId) ?? list.data?.items.find((a) => a.id === selectedId);
  const isRunning = selected?.status === "running";

  const logs = useQuery({ ...seoAuditLogsQuery(selectedId ?? "", isRunning), enabled: Boolean(selectedId) });
  const pages = useQuery({ ...seoAuditPagesQuery(selectedId ?? "", { page: 1, pageSize: 20 }), enabled: Boolean(selectedId) && tab === "pages" });
  const comparison = useQuery({
    ...seoAuditComparisonQuery(baselineId, candidateId),
    enabled: Boolean(baselineId && candidateId) && tab === "compare",
  });

  const environments = useMemo(
    () => Array.from(new Set((allAudits.data?.items ?? []).map((a) => a.environment))),
    [allAudits.data],
  );

  const columns: DataGridColumn<SeoAudit>[] = [
    {
      id: "name",
      header: "Audit",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="truncate font-mono text-[10px] text-muted-foreground">{row.targetUrl}</p>
        </div>
      ),
    },
    { id: "environment", header: "Environment", hideBelow: "md", cell: (row) => <span className="text-xs capitalize">{row.environment}</span> },
    { id: "scope", header: "Scope", hideBelow: "lg", cell: (row) => <span className="text-xs capitalize">{row.scope.replace("-", " ")}</span> },
    { id: "status", header: "Status", cell: (row) => <ToneBadge tone={statusTone[row.status]} className="capitalize">{row.status}</ToneBadge> },
    {
      id: "progress",
      header: "Progress",
      align: "right",
      cell: (row) => <span className="font-mono text-xs">{row.progress}%</span>,
    },
    {
      id: "score",
      header: "Overall",
      align: "right",
      cell: (row) => <span className="font-mono text-xs">{row.scores.overall}</span>,
    },
    {
      id: "created",
      header: "Created",
      align: "right",
      hideBelow: "lg",
      cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{relativeTime(row.createdAt)}</span>,
    },
  ];

  const rowActions = (row: SeoAudit) => (
    <div className="flex items-center gap-1">
      {(row.status === "draft" || row.status === "queued" || row.status === "paused" || row.status === "failed" || row.status === "cancelled") && (
        <ActionButton size="sm" variant="ghost" className="h-7 px-2" onAction={() => seoAuditService.run(row.id).then(invalidate)} successMessage="Audit started">
          <Play className="size-3.5" />
        </ActionButton>
      )}
      {row.status === "running" && (
        <ActionButton size="sm" variant="ghost" className="h-7 px-2" onAction={() => seoAuditService.pause(row.id).then(invalidate)} successMessage="Audit paused">
          <Pause className="size-3.5" />
        </ActionButton>
      )}
      {row.status === "paused" && (
        <ActionButton size="sm" variant="ghost" className="h-7 px-2" onAction={() => seoAuditService.resume(row.id).then(invalidate)} successMessage="Audit resumed">
          <RotateCcw className="size-3.5" />
        </ActionButton>
      )}
      {(row.status === "running" || row.status === "paused") && (
        <ActionButton size="sm" variant="ghost" className="h-7 px-2" onAction={() => seoAuditService.cancel(row.id).then(invalidate)} successMessage="Audit cancelled">
          <StopCircle className="size-3.5" />
        </ActionButton>
      )}
      <ActionButton
        size="sm"
        variant="ghost"
        className="h-7 px-2"
        onAction={() => seoAuditService.save(row.id, !row.saved).then(invalidate)}
        successMessage={row.saved ? "Removed from saved views" : "Saved as view"}
      >
        {row.saved ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
      </ActionButton>
      <Button size="sm" variant="ghost" className="h-7 px-2 text-critical" onClick={() => setDeleteTarget(row)}>
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );

  return (
    <ManagementLayout
      title="SEO Audits"
      description="Run, monitor and compare full-site crawls that power every SEO signal in the platform."
      actions={
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-3.5" /> Create audit
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create audit</DialogTitle>
            </DialogHeader>
            <FormShell<DraftForm>
              schema={draftSchema}
              defaultValues={{ name: "", targetUrl: "https://", environment: "production", scope: "full-site", maxPages: 250, tags: "" }}
              submitLabel="Create audit"
              successMessage="Audit created"
              guardUnsavedChanges={false}
              onCancel={() => setCreateOpen(false)}
              onSubmit={async (values) => {
                const draft: AuditDraft = {
                  name: values.name,
                  targetUrl: values.targetUrl,
                  environment: values.environment,
                  scope: values.scope,
                  maxPages: values.maxPages,
                  includeSubdomains: false,
                  respectRobots: true,
                  categories: seoCategories as SeoCategory[],
                  tags: values.tags ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
                };
                const created = await seoAuditService.create(draft);
                invalidate();
                setSelectedId(created.id);
                setCreateOpen(false);
              }}
            >
              {(form) => (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Name</Label>
                    <Input {...form.register("name")} placeholder="Q3 full-site audit" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Target URL</Label>
                    <Input {...form.register("targetUrl")} placeholder="https://www.example.com" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Environment</Label>
                      <Input {...form.register("environment")} placeholder="production" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Scope</Label>
                      <Select value={form.watch("scope")} onValueChange={(v) => form.setValue("scope", v as SeoAudit["scope"], { shouldDirty: true })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {scopes.map((s) => (
                            <SelectItem key={s} value={s}>{s.replace("-", " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Max pages</Label>
                      <Input type="number" {...form.register("maxPages")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Tags (comma separated)</Label>
                      <Input {...form.register("tags")} placeholder="release, quarterly" />
                    </div>
                  </div>
                </div>
              )}
            </FormShell>
          </DialogContent>
        </Dialog>
      }
    >
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Audits</TabsTrigger>
          <TabsTrigger value="pages" disabled={!selectedId}>Audited pages</TabsTrigger>
          <TabsTrigger value="compare">Comparison</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <MasterDetail
            hasSelection={Boolean(selected)}
            className="min-h-[560px]"
            list={
              <DataGrid
                columns={columns}
                rows={list.data?.items}
                rowKey={(row) => row.id}
                isLoading={list.isLoading}
                isError={list.isError}
                onRetry={() => list.refetch()}
                search={search}
                onSearchChange={(v) => { setSearch(v); setPage(1); }}
                searchPlaceholder="Search audits, targets…"
                filterBar={
                  <FilterBar
                    items={[
                      {
                        id: "status", label: "Status", value: status, onChange: (v) => { setStatus(v); setPage(1); },
                        options: (["draft", "queued", "running", "paused", "completed", "failed", "cancelled"] as AuditStatus[]).map((s) => ({ label: s, value: s })),
                      },
                      {
                        id: "environment", label: "Environment", value: environment, onChange: (v) => { setEnvironment(v); setPage(1); },
                        options: environments.map((e) => ({ label: e, value: e })),
                      },
                      {
                        id: "scope", label: "Scope", value: scope, onChange: (v) => { setScope(v); setPage(1); },
                        options: scopes.map((s) => ({ label: s.replace("-", " "), value: s })),
                      },
                    ]}
                    onReset={() => { setStatus("all"); setEnvironment("all"); setScope("all"); setPage(1); }}
                  />
                }
                page={page}
                pageSize={10}
                total={list.data?.total ?? 0}
                onPageChange={setPage}
                onRowClick={(row) => setSelectedId(row.id)}
                rowActions={rowActions}
                emptyTitle="No audits yet"
                emptyDescription="Create your first audit to start crawling."
              />
            }
            detail={
              selected && (
                <InspectorPanel title={selected.name} subtitle={selected.targetUrl} onClose={() => setSelectedId(undefined)}>
                  <div className="space-y-4">
                    <PropertyPanel
                      columns={2}
                      rows={[
                        { label: "Status", value: <ToneBadge tone={statusTone[selected.status]} className="capitalize">{selected.status}</ToneBadge> },
                        { label: "Progress", value: `${selected.progress}%` },
                        { label: "Pages crawled", value: `${selected.pagesCrawled}/${selected.pagesTotal}` },
                        { label: "Overall score", value: selected.scores.overall },
                        { label: "Created", value: formatDate(selected.createdAt) },
                        { label: "Created by", value: selected.createdBy },
                      ]}
                    />
                    <div>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Issue counts</p>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(selected.issueCounts).map(([sev, count]) => (
                          <ToneBadge key={sev} tone={sev === "critical" ? "critical" : sev === "high" ? "high" : sev === "medium" ? "medium" : "muted"} className="capitalize">
                            {sev}: {count}
                          </ToneBadge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live logs</p>
                      <TerminalViewer
                        logs={(logs.data ?? []).map((l, i) => ({
                          id: `${selected.id}-${i}`,
                          timestamp: l.at,
                          level: l.level === "warn" ? "warn" : l.level,
                          source: "audit",
                          message: l.message,
                        }))}
                        following={isRunning}
                        height={260}
                      />
                    </div>
                  </div>
                </InspectorPanel>
              )
            }
          />
        </TabsContent>

        <TabsContent value="pages">
          {selected ? (
            <DataGrid
              columns={[
                { id: "url", header: "URL", cell: (row) => <span className="truncate font-mono text-xs">{row.url}</span> },
                { id: "title", header: "Title", hideBelow: "md", cell: (row) => <span className="truncate text-xs">{row.title}</span> },
                { id: "status", header: "Status", align: "right", cell: (row) => <span className="font-mono text-xs">{row.statusCode}</span> },
                { id: "score", header: "Overall", align: "right", cell: (row) => <span className="font-mono text-xs">{row.scores.overall}</span> },
                { id: "issues", header: "Issues", align: "right", cell: (row) => <span className="font-mono text-xs">{row.issueCount}</span> },
              ]}
              rows={pages.data?.items}
              rowKey={(row) => row.id}
              isLoading={pages.isLoading}
              isError={pages.isError}
              onRetry={() => pages.refetch()}
              emptyTitle="No pages crawled"
              emptyDescription="Run this audit to crawl and analyze pages."
            />
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">Select an audit to view its pages.</p>
          )}
        </TabsContent>

        <TabsContent value="compare" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Baseline audit</Label>
              <Select value={baselineId} onValueChange={setBaselineId}>
                <SelectTrigger><SelectValue placeholder="Select baseline" /></SelectTrigger>
                <SelectContent>
                  {(allAudits.data?.items ?? []).map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Candidate audit</Label>
              <Select value={candidateId} onValueChange={setCandidateId}>
                <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                <SelectContent>
                  {(allAudits.data?.items ?? []).map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {comparison.isLoading && <p className="text-sm text-muted-foreground">Comparing audits…</p>}
          {comparison.data && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries(comparison.data.scoreDeltas).map(([key, delta]) => (
                  <div key={key} className="rounded-md border border-border p-3 text-center">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{key}</p>
                    <p className={`font-mono text-lg font-semibold ${delta > 0 ? "text-success" : delta < 0 ? "text-critical" : "text-muted-foreground"}`}>
                      {delta > 0 ? "+" : ""}{delta}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium">Resolved issues ({comparison.data.resolvedIssues.length})</p>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {comparison.data.resolvedIssues.map((i) => <li key={i.id}>· {i.title}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">New issues ({comparison.data.newIssues.length})</p>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {comparison.data.newIssues.map((i) => <li key={i.id}>· {i.title}</li>)}
                  </ul>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{comparison.data.unchangedCount} findings unchanged between audits.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(undefined)}
        title="Delete audit"
        description={`This permanently removes "${deleteTarget?.name}" and its crawl data.`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleteTarget) return;
          await seoAuditService.remove(deleteTarget.id);
          if (selectedId === deleteTarget.id) setSelectedId(undefined);
          toast.success("Audit deleted");
          invalidate();
          setDeleteTarget(undefined);
        }}
      />
    </ManagementLayout>
  );
}
