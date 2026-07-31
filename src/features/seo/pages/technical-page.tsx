import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  ActionButton,
  ConfirmationDialog,
  DataGrid,
  type DataGridColumn,
  Drawer,
  IssueExplorer,
  InspectorPanel,
  JSONViewer,
  MasterDetail,
  PageState,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { aiSeoAdvisorService, optimizationTaskService, seoIssueService } from "@/services/seo";
import type { AiExplanation, BeforeAfter, DuplicateGroup, RedirectChain, SeoIssue, TechnicalCheck, TechnicalCheckGroup } from "@/services/seo/types";
import {
  duplicateUrlsQuery,
  redirectChainsQuery,
  seoAuditsQuery,
  seoIssueComparisonQuery,
  technicalChecksQuery,
  technicalGroupQuery,
} from "../queries";

const groupLabels: Record<TechnicalCheckGroup, string> = {
  titles: "Titles",
  descriptions: "Descriptions",
  canonical: "Canonical",
  robots: "Robots",
  sitemap: "Sitemap",
  "status-codes": "Status codes",
  "redirect-chains": "Redirect chains",
  "duplicate-urls": "Duplicate URLs",
  "url-structure": "URL structure",
  "open-graph": "Open Graph",
  "twitter-cards": "Twitter Cards",
  manifest: "Manifest",
  favicons: "Favicons",
};

function statusTone(status: TechnicalCheck["status"]) {
  return status === "pass" ? "success" : status === "warn" ? "medium" : status === "fail" ? "critical" : "muted";
}

function IssueDetail({ issue, auditId }: { issue: SeoIssue; auditId: string }) {
  const queryClient = useQueryClient();
  const [compareOpen, setCompareOpen] = useState(false);
  const [explainOpen, setExplainOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [explanation, setExplanation] = useState<AiExplanation | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const compare = useQuery({ ...seoIssueComparisonQuery(issue.id), enabled: compareOpen });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const setStatus = useMutation({
    mutationFn: (status: "in-progress" | "resolved") => seoIssueService.setStatus(issue.id, status),
    onSuccess: () => {
      invalidate();
      toast.success("Issue status updated");
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to update status"),
  });

  const recheck = useMutation({
    mutationFn: () => seoIssueService.recheck(issue.id),
    onSuccess: (result) => {
      invalidate();
      toast.success(`Recheck complete — ${result.message}`);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Recheck failed"),
  });

  const assign = useMutation({
    mutationFn: (name: string) => seoIssueService.assign(issue.id, `user-${name.toLowerCase().replace(/\s+/g, "-")}`, name),
    onSuccess: () => {
      invalidate();
      toast.success("Issue assigned");
      setAssignOpen(false);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Assign failed"),
  });

  const createTask = useMutation({
    mutationFn: () => optimizationTaskService.createFromIssue(issue.id),
    onSuccess: () => {
      invalidate();
      toast.success("Developer task created");
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to create task"),
  });

  const explain = useMutation({
    mutationFn: () => aiSeoAdvisorService.explain(issue.id),
    onSuccess: (data) => {
      setExplanation(data);
      setExplainOpen(true);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Explanation failed"),
  });

  return (
    <InspectorPanel title={issue.title} subtitle={issue.url}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          <ToneBadge tone={issue.severity === "critical" ? "critical" : issue.severity === "high" ? "high" : issue.severity === "medium" ? "medium" : "low"} className="capitalize">
            {issue.severity}
          </ToneBadge>
          <Badge variant="outline" className="text-[10px] capitalize">{issue.status}</Badge>
          <Badge variant="outline" className="text-[10px] capitalize">{issue.difficulty}</Badge>
          <Badge variant="outline" className="text-[10px]">Impact {issue.seoImpact}</Badge>
          <Badge variant="outline" className="text-[10px]">{issue.effortHours}h effort</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{issue.description}</p>
        {issue.evidence && (
          <div className="rounded-md border border-border bg-muted/30 p-2.5 font-mono text-[11px]">{issue.evidence}</div>
        )}
        <p className="text-xs"><span className="font-medium">Recommendation: </span>{issue.recommendation}</p>

        <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
          <ActionButton size="sm" variant="outline" onAction={() => setDetailsOpen(true)}>View details</ActionButton>
          <ActionButton size="sm" variant="outline" onAction={() => setAssignOpen(true)}>Assign</ActionButton>
          <ActionButton
            size="sm"
            variant="outline"
            disabled={issue.status === "in-progress"}
            onAction={() => setStatus.mutateAsync("in-progress")}
          >
            Mark in progress
          </ActionButton>
          <ActionButton
            size="sm"
            disabled={issue.status === "resolved"}
            onAction={() => setStatus.mutateAsync("resolved")}
          >
            Resolve
          </ActionButton>
          <ActionButton size="sm" variant="outline" onAction={() => recheck.mutateAsync()}>Recheck</ActionButton>
          <ActionButton size="sm" variant="outline" onAction={() => setCompareOpen(true)}>Compare before/after</ActionButton>
          <ActionButton size="sm" variant="ghost" onAction={() => explain.mutateAsync()}>Generate AI explanation</ActionButton>
          <ActionButton size="sm" variant="ghost" onAction={() => createTask.mutateAsync()}>Generate developer task</ActionButton>
        </div>
      </div>

      <Drawer open={detailsOpen} onOpenChange={setDetailsOpen} title="Issue details" description={issue.code}>
        <JSONViewer data={issue} name="issue" />
      </Drawer>

      <ConfirmationDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        title="Assign issue"
        description="Assign this finding to a teammate for remediation."
        confirmLabel="Assign"
        onConfirm={async () => { await assign.mutateAsync("Jordan Ellis"); }}
      >
        <p className="text-xs text-muted-foreground">Assignee: Jordan Ellis (demo owner)</p>
      </ConfirmationDialog>

      <Drawer open={compareOpen} onOpenChange={setCompareOpen} title="Before / after" description={issue.title}>
        <PageState isLoading={compare.isLoading} isError={compare.isError} onRetry={() => compare.refetch()}>
          {compare.data && <BeforeAfterView data={compare.data} />}
        </PageState>
      </Drawer>

      <Drawer open={explainOpen} onOpenChange={setExplainOpen} title="AI explanation" description="Generated by the SEO advisor">
        {explanation && (
          <div className="space-y-3 text-sm">
            <p>{explanation.summary}</p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {explanation.reasoning.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <div className="space-y-1">
              {explanation.references.map((ref) => (
                <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" className="block text-xs text-primary underline">
                  {ref.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </InspectorPanel>
  );
}

function BeforeAfterView({ data }: { data: BeforeAfter }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-md border border-border p-2.5">
          <p className="mb-1 text-[10px] font-semibold uppercase text-muted-foreground">Before</p>
          <p className="text-xs">{data.before.value}</p>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">Score {data.before.score}</p>
        </div>
        <div className="rounded-md border border-[var(--chart-2)]/40 bg-[var(--chart-2)]/5 p-2.5">
          <p className="mb-1 text-[10px] font-semibold uppercase text-muted-foreground">After</p>
          <p className="text-xs">{data.after.value}</p>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">Score {data.after.score}</p>
        </div>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        {data.improvements.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

function GroupWorkspace({ auditId, group }: { auditId: string; group: TechnicalCheckGroup }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SeoIssue | null>(null);
  const query = useQuery(technicalGroupQuery(auditId, group, { page, pageSize: 10, search }));

  return (
    <div className="space-y-3">
      <input
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        placeholder="Search findings…"
        className="h-9 w-full max-w-sm rounded-md border border-border bg-background px-3 text-sm"
      />
      <PageState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} isEmpty={query.data?.items.length === 0}>
        <MasterDetail
          hasSelection={Boolean(selected)}
          list={
            <IssueExplorer
              issues={query.data?.items ?? []}
              selectedId={selected?.id}
              onSelect={setSelected}
            />
          }
          detail={selected && <IssueDetail issue={selected} auditId={auditId} />}
        />
      </PageState>
      {query.data && query.data.total > 10 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Page {page} of {Math.ceil(query.data.total / 10)}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="disabled:opacity-40">Previous</button>
            <button disabled={page * 10 >= query.data.total} onClick={() => setPage((p) => p + 1)} className="disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

function RedirectChainsTab({ auditId }: { auditId: string }) {
  const query = useQuery(redirectChainsQuery(auditId));
  const columns: DataGridColumn<RedirectChain>[] = [
    { id: "source", header: "Source", cell: (r) => <span className="truncate font-mono text-xs">{r.source}</span> },
    { id: "hops", header: "Hops", align: "right", cell: (r) => <span className="font-mono text-xs">{r.hops.length}</span> },
    { id: "final", header: "Final URL", hideBelow: "md", cell: (r) => <span className="truncate font-mono text-xs">{r.finalUrl}</span> },
    { id: "status", header: "Final status", align: "right", cell: (r) => <span className="font-mono text-xs">{r.finalStatus}</span> },
    { id: "loop", header: "Loop", cell: (r) => (r.loop ? <ToneBadge tone="critical">Loop</ToneBadge> : <ToneBadge tone="success">Clean</ToneBadge>) },
  ];
  return (
    <DataGrid
      columns={columns}
      rows={query.data}
      rowKey={(r) => r.id}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      emptyTitle="No redirect chains detected"
    />
  );
}

function DuplicateUrlsTab({ auditId }: { auditId: string }) {
  const query = useQuery(duplicateUrlsQuery(auditId));
  const columns: DataGridColumn<DuplicateGroup>[] = [
    { id: "signature", header: "Signature", cell: (r) => <span className="font-mono text-xs">{r.signature}</span> },
    { id: "reason", header: "Reason", cell: (r) => <Badge variant="outline" className="text-[10px] capitalize">{r.reason.replace(/-/g, " ")}</Badge> },
    { id: "urls", header: "URLs", cell: (r) => <span className="text-xs text-muted-foreground">{r.urls.length} URLs</span> },
    { id: "canonical", header: "Canonical target", hideBelow: "md", cell: (r) => <span className="truncate font-mono text-xs">{r.canonicalTarget ?? "—"}</span> },
  ];
  return (
    <DataGrid
      columns={columns}
      rows={query.data}
      rowKey={(r) => r.id}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      emptyTitle="No duplicate URLs detected"
    />
  );
}

export function TechnicalPage() {
  const auditsQuery = useQuery(seoAuditsQuery({ page: 1, pageSize: 1 }));
  const auditId = auditsQuery.data?.items[0]?.id ?? "";
  const checks = useQuery({ ...technicalChecksQuery(auditId), enabled: Boolean(auditId) });
  const [activeGroup, setActiveGroup] = useState<TechnicalCheckGroup | null>(null);

  const groupedChecks = useMemo(() => checks.data ?? [], [checks.data]);

  return (
    <ManagementLayout title="Technical SEO" description="Titles, canonical, robots, sitemap, status codes and structural checks across the latest audit.">
      <PageState isLoading={auditsQuery.isLoading || checks.isLoading} isError={auditsQuery.isError || checks.isError} onRetry={() => { auditsQuery.refetch(); checks.refetch(); }} isEmpty={!auditId}>
        <Tabs defaultValue="checks">
          <TabsList>
            <TabsTrigger value="checks">Checks</TabsTrigger>
            <TabsTrigger value="redirects">Redirect chains</TabsTrigger>
            <TabsTrigger value="duplicates">Duplicate URLs</TabsTrigger>
          </TabsList>
          <TabsContent value="checks" className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {groupedChecks.map((check) => (
                <button
                  key={check.id}
                  onClick={() => setActiveGroup(check.group)}
                  className={`rounded-lg border p-3.5 text-left transition-colors hover:border-ring/50 ${activeGroup === check.group ? "border-ring/60 bg-accent/40" : "border-border"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{groupLabels[check.group]}</p>
                    <ToneBadge tone={statusTone(check.status)} className="capitalize">{check.status.replace("-", " ")}</ToneBadge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{check.detail}</p>
                  <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                    {check.passed} passed · {check.warned} warned · {check.failed} failed · {check.coverage}% coverage
                  </p>
                </button>
              ))}
            </div>
            {activeGroup ? (
              <div className="panel p-4">
                <p className="mb-3 text-sm font-semibold">{groupLabels[activeGroup]} findings</p>
                <GroupWorkspace auditId={auditId} group={activeGroup} />
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Select a check above to explore its findings.
              </p>
            )}
          </TabsContent>
          <TabsContent value="redirects">
            <RedirectChainsTab auditId={auditId} />
          </TabsContent>
          <TabsContent value="duplicates">
            <DuplicateUrlsTab auditId={auditId} />
          </TabsContent>
        </Tabs>
      </PageState>
    </ManagementLayout>
  );
}
