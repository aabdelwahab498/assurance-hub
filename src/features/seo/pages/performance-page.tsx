import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ActionButton,
  CoverageBarChart,
  EnterpriseDataGrid,
  PageState,
  PerformanceTimeline,
  ToneBadge,
} from "@/shared/components";
import { MonitoringLayout } from "@/shared/layouts";
import { formatBytes } from "@/shared/utils/format";
import {
  performanceTimelineQuery,
  renderBlockingQuery,
  resourceBreakdownQuery,
} from "@/features/seo/queries";
import { optimizationTaskService, seoIssueService } from "@/services/seo";
import { seoQueryRoot } from "@/features/seo/queries";
import type { ResourceBreakdown } from "@/services/seo/types";

const kindLabel: Record<ResourceBreakdown["kind"], string> = {
  javascript: "JavaScript",
  css: "CSS",
  image: "Images",
  font: "Fonts",
  html: "HTML",
  other: "Other",
};

export function PerformancePage() {
  const queryClient = useQueryClient();
  const resources = useQuery(resourceBreakdownQuery());
  const renderBlocking = useQuery(renderBlockingQuery());
  const timeline = useQuery(performanceTimelineQuery());
  const [creatingId, setCreatingId] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: seoQueryRoot });

  const createTask = useMutation({
    mutationFn: async (resource: ResourceBreakdown) => {
      const issues = await seoIssueService.list({ filters: { category: "performance" }, search: resource.label, pageSize: 1 });
      const issue = issues.items[0];
      if (!issue) throw new Error("No linked finding available for this resource yet");
      return optimizationTaskService.createFromIssue(issue.id, {
        title: `Optimize ${resource.label}`,
        description: `Reduce ${kindLabel[resource.kind]} payload for ${resource.label} — currently ${formatBytes(resource.bytes)} against a ${formatBytes(resource.budgetBytes)} budget.`,
      });
    },
    onMutate: (resource) => setCreatingId(resource.id),
    onSuccess: () => {
      invalidate();
      toast.success("Optimization task created");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create task"),
    onSettled: () => setCreatingId(null),
  });

  const coverageData = (resources.data ?? []).map((r) => ({
    label: kindLabel[r.kind],
    value: Math.min(100, Math.round((r.budgetBytes / Math.max(r.bytes, 1)) * 100)),
  }));

  const overBudget = (resources.data ?? []).filter((r) => r.bytes > r.budgetBytes);

  return (
    <MonitoringLayout
      title="Performance"
      description="Resource weight, render-blocking assets and the performance timeline behind your Core Web Vitals."
      actions={
        <Button variant="outline" size="sm" onClick={() => { resources.refetch(); renderBlocking.refetch(); timeline.refetch(); }}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="panel space-y-3 p-4">
          <p className="text-sm font-semibold">Resource weight vs. budget</p>
          <PageState isLoading={resources.isLoading} isError={resources.isError} onRetry={() => resources.refetch()} isEmpty={coverageData.length === 0}>
            <CoverageBarChart data={coverageData} />
          </PageState>
        </div>
        <div className="panel space-y-3 p-4">
          <p className="text-sm font-semibold">Performance trend</p>
          <PageState isLoading={timeline.isLoading} isError={timeline.isError} onRetry={() => timeline.refetch()} isEmpty={!timeline.data?.length}>
            <PerformanceTimeline data={timeline.data ?? []} metric="performance" />
          </PageState>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold">Budget table</p>
        <EnterpriseDataGrid
          rows={resources.data}
          isLoading={resources.isLoading}
          isError={resources.isError}
          onRetry={() => resources.refetch()}
          rowKey={(r) => r.id}
          emptyTitle="No resources analyzed"
          columns={[
            { id: "label", header: "Resource", cell: (r) => <span className="font-medium">{r.label}</span> },
            { id: "kind", header: "Kind", cell: (r) => <span className="capitalize">{kindLabel[r.kind]}</span> },
            { id: "bytes", header: "Size", align: "right", cell: (r) => <span className="font-mono text-xs">{formatBytes(r.bytes)}</span> },
            { id: "gzip", header: "Gzipped", align: "right", cell: (r) => <span className="font-mono text-xs">{formatBytes(r.gzipBytes)}</span> },
            { id: "requests", header: "Requests", align: "right", cell: (r) => <span className="font-mono text-xs">{r.requests}</span> },
            { id: "budget", header: "Budget", align: "right", cell: (r) => <span className="font-mono text-xs">{formatBytes(r.budgetBytes)}</span> },
            {
              id: "status",
              header: "Status",
              cell: (r) => (
                <ToneBadge tone={r.bytes > r.budgetBytes ? "critical" : "success"}>
                  {r.bytes > r.budgetBytes ? "Over budget" : "Within budget"}
                </ToneBadge>
              ),
            },
          ]}
          rowActions={(r) => (
            <ActionButton
              size="sm"
              variant="ghost"
              disabled={creatingId === r.id}
              onAction={() => createTask.mutateAsync(r)}
            >
              Create task
            </ActionButton>
          )}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold">Render-blocking resources ({renderBlocking.data?.length ?? 0})</p>
        <EnterpriseDataGrid
          rows={renderBlocking.data}
          isLoading={renderBlocking.isLoading}
          isError={renderBlocking.isError}
          onRetry={() => renderBlocking.refetch()}
          rowKey={(r) => r.id}
          emptyTitle="No render-blocking resources"
          emptyDescription="Every discovered resource is loaded asynchronously or deferred."
          columns={[
            { id: "label", header: "Resource", cell: (r) => <span className="font-medium">{r.label}</span> },
            { id: "kind", header: "Kind", cell: (r) => <span className="capitalize">{kindLabel[r.kind]}</span> },
            { id: "bytes", header: "Size", align: "right", cell: (r) => <span className="font-mono text-xs">{formatBytes(r.bytes)}</span> },
            { id: "requests", header: "Requests", align: "right", cell: (r) => <span className="font-mono text-xs">{r.requests}</span> },
          ]}
          rowActions={(r) => (
            <ActionButton
              size="sm"
              variant="ghost"
              disabled={creatingId === r.id}
              onAction={() => createTask.mutateAsync(r)}
            >
              Create task
            </ActionButton>
          )}
        />
      </div>

      {overBudget.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {overBudget.length} resource{overBudget.length === 1 ? "" : "s"} currently exceed their performance budget.
        </p>
      )}
    </MonitoringLayout>
  );
}
