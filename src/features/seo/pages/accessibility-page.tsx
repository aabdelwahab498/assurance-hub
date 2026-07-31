import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ActionButton,
  AccessibilityMatrix,
  EnterpriseDataGrid,
  FilterBar,
  InspectorPanel,
  MetricCard,
  MetricCardSkeleton,
  PageState,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
} from "@/shared/components";
import { MonitoringLayout } from "@/shared/layouts";
import { issueStatusTone } from "@/shared/utils/mappings";
import {
  a11yMatrixQuery,
  a11ySummaryQuery,
  a11yViolationsQuery,
  seoQueryRoot,
} from "@/features/seo/queries";
import { optimizationTaskService, seoIssueService } from "@/services/seo";
import type { AccessibilityViolation } from "@/services/seo/types";
import type { QueryParams } from "@/shared/types";

const groupOptions = [
  "aria",
  "contrast",
  "keyboard",
  "alt-text",
  "labels",
  "headings",
  "landmarks",
  "focus-order",
].map((v) => ({ label: v.replace("-", " "), value: v }));

const levelOptions = ["A", "AA", "AAA"].map((v) => ({ label: v, value: v }));
const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: v, value: v }));
const statusOptions = ["open", "triaged", "in-progress", "resolved", "closed", "reopened", "ignored"].map((v) => ({
  label: v.replace("-", " "),
  value: v,
}));

export function AccessibilityPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AccessibilityViolation | null>(null);

  const params: QueryParams = {
    page,
    pageSize: 15,
    search: search || undefined,
    filters: {
      group: group === "all" ? undefined : group,
      severity: severity === "all" ? undefined : severity,
      level: level === "all" ? undefined : level,
      status: status === "all" ? undefined : status,
    },
  };

  const summary = useQuery(a11ySummaryQuery());
  const matrix = useQuery(a11yMatrixQuery());
  const violations = useQuery(a11yViolationsQuery(params));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: seoQueryRoot });

  const linkedIssue = async (v: AccessibilityViolation) => {
    const issues = await seoIssueService.list({ filters: { category: "accessibility" }, search: v.rule, pageSize: 1 });
    const issue = issues.items[0];
    if (!issue) throw new Error("No linked SEO finding found for this violation");
    return issue;
  };

  const assign = useMutation({
    mutationFn: async (v: AccessibilityViolation) => {
      const issue = await linkedIssue(v);
      return seoIssueService.assign(issue.id, "user-current", "You");
    },
    onSuccess: () => {
      invalidate();
      toast.success("Assigned to you");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Assign failed"),
  });

  const setInProgress = useMutation({
    mutationFn: async (v: AccessibilityViolation) => {
      const issue = await linkedIssue(v);
      return seoIssueService.setStatus(issue.id, "in-progress");
    },
    onSuccess: () => {
      invalidate();
      toast.success("Marked in progress");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  const resolve = useMutation({
    mutationFn: async (v: AccessibilityViolation) => {
      const issue = await linkedIssue(v);
      return seoIssueService.setStatus(issue.id, "resolved");
    },
    onSuccess: () => {
      invalidate();
      toast.success("Violation resolved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Resolve failed"),
  });

  const recheck = useMutation({
    mutationFn: async (v: AccessibilityViolation) => {
      const issue = await linkedIssue(v);
      return seoIssueService.recheck(issue.id);
    },
    onSuccess: (result) => {
      invalidate();
      toast.success(result.message);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Recheck failed"),
  });

  const createTask = useMutation({
    mutationFn: async (v: AccessibilityViolation) => {
      const issue = await linkedIssue(v);
      return optimizationTaskService.createFromIssue(issue.id, { title: `Fix accessibility: ${v.rule}` });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Optimization task created");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create task"),
  });

  const rows = violations.data?.items ?? [];

  return (
    <MonitoringLayout
      title="Accessibility"
      description="WCAG success-criteria coverage and every open violation, with remediation hand-off to optimization tasks."
      actions={
        <Button variant="outline" size="sm" onClick={() => { summary.refetch(); matrix.refetch(); violations.refetch(); }}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
      metrics={
        summary.isLoading
          ? Array.from({ length: 4 }, (_, i) => <MetricCardSkeleton key={i} />)
          : summary.data?.map((m) => <MetricCard key={m.id} metric={m} />)
      }
    >
      <div className="panel space-y-3 p-4">
        <p className="text-sm font-semibold">WCAG success criteria matrix</p>
        <PageState isLoading={matrix.isLoading} isError={matrix.isError} onRetry={() => matrix.refetch()} isEmpty={!matrix.data?.length}>
          <AccessibilityMatrix cells={matrix.data ?? []} />
        </PageState>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-2">
          <p className="text-sm font-semibold">Violations</p>
          <EnterpriseDataGrid
            rows={rows}
            isLoading={violations.isLoading}
            isError={violations.isError}
            onRetry={() => violations.refetch()}
            rowKey={(v) => v.id}
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            searchPlaceholder="Search rule, selector, URL…"
            filterBar={
              <FilterBar
                items={[
                  { id: "group", label: "Group", value: group, options: groupOptions, onChange: (v) => { setGroup(v); setPage(1); } },
                  { id: "severity", label: "Severity", value: severity, options: severityOptions, onChange: (v) => { setSeverity(v); setPage(1); } },
                  { id: "level", label: "Level", value: level, options: levelOptions, onChange: (v) => { setLevel(v); setPage(1); } },
                  { id: "status", label: "Status", value: status, options: statusOptions, onChange: (v) => { setStatus(v); setPage(1); } },
                ]}
                onReset={() => { setGroup("all"); setSeverity("all"); setLevel("all"); setStatus("all"); setPage(1); }}
              />
            }
            page={page}
            pageSize={15}
            total={violations.data?.total}
            onPageChange={setPage}
            onRowClick={setSelected}
            emptyTitle="No violations match these filters"
            columns={[
              { id: "rule", header: "Rule", cell: (v) => <span className="font-medium">{v.rule}</span> },
              { id: "group", header: "Group", cell: (v) => <span className="capitalize">{v.group.replace("-", " ")}</span> },
              { id: "level", header: "Level", cell: (v) => <span className="font-mono text-xs">{v.level}</span> },
              { id: "severity", header: "Severity", cell: (v) => <SeverityBadge severity={v.severity} /> },
              { id: "status", header: "Status", cell: (v) => <ToneBadge tone={issueStatusTone[v.status]} className="capitalize">{v.status}</ToneBadge> },
              { id: "nodes", header: "Nodes", align: "right", cell: (v) => <span className="font-mono text-xs">{v.nodes}</span> },
            ]}
          />
        </div>

        {selected && (
          <InspectorPanel title={selected.rule} subtitle={selected.url} onClose={() => setSelected(null)}>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <SeverityBadge severity={selected.severity} />
                <ToneBadge tone={issueStatusTone[selected.status]} className="capitalize">{selected.status}</ToneBadge>
                <ToneBadge tone="info">{selected.level}</ToneBadge>
              </div>
              <PropertyPanel
                rows={[
                  { label: "WCAG criterion", value: selected.wcagCriterion },
                  { label: "Selector", value: <code className="font-mono text-xs">{selected.selector}</code> },
                  { label: "Help", value: selected.help },
                  { label: "Remediation reference", value: selected.helpUrl },
                  { label: "Nodes affected", value: selected.nodes },
                ]}
              />
              <div className="flex flex-wrap gap-1.5">
                <ActionButton size="sm" variant="outline" onAction={() => assign.mutateAsync(selected)}>
                  Assign
                </ActionButton>
                <ActionButton size="sm" variant="outline" onAction={() => setInProgress.mutateAsync(selected)}>
                  Mark in progress
                </ActionButton>
                <ActionButton size="sm" onAction={() => resolve.mutateAsync(selected)}>
                  Resolve
                </ActionButton>
                <ActionButton size="sm" variant="outline" onAction={() => recheck.mutateAsync(selected)}>
                  Recheck
                </ActionButton>
                <ActionButton size="sm" variant="ghost" onAction={() => createTask.mutateAsync(selected)}>
                  Create task
                </ActionButton>
              </div>
            </div>
          </InspectorPanel>
        )}
      </div>
    </MonitoringLayout>
  );
}
