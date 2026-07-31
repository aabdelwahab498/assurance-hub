import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ActionButton,
  IssueExplorer,
  InspectorPanel,
  PageState,
  PerformanceTimeline,
  PropertyPanel,
  ToneBadge,
  WebVitalCard,
} from "@/shared/components";
import { issueStatusTone } from "@/shared/utils/mappings";
import { MonitoringLayout } from "@/shared/layouts";
import { performanceTimelineQuery, seoIssuesQuery, webVitalsQuery } from "@/features/seo/queries";
import { seoIssueService, optimizationTaskService } from "@/services/seo";
import type { SeoIssue, VitalName } from "@/services/seo/types";

const budgetLabel: Record<string, string> = {
  LCP: "Largest Contentful Paint",
  CLS: "Cumulative Layout Shift",
  INP: "Interaction to Next Paint",
  TTFB: "Time to First Byte",
  FCP: "First Contentful Paint",
  SpeedIndex: "Speed Index",
};

export function VitalsPage() {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState<VitalName | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<SeoIssue | null>(null);

  const vitals = useQuery(webVitalsQuery());
  const timeline = useQuery(performanceTimelineQuery());
  const issues = useQuery(seoIssuesQuery({ filters: { category: "performance" }, pageSize: 100 }));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Parameters<typeof seoIssueService.setStatus>[1] }) =>
      seoIssueService.setStatus(id, status),
    onSuccess: () => {
      invalidate();
      toast.success("Finding updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  const recheck = useMutation({
    mutationFn: (id: string) => seoIssueService.recheck(id),
    onSuccess: (result) => {
      invalidate();
      toast.success(result.message);
    },
  });

  const createTask = useMutation({
    mutationFn: (issueId: string) => optimizationTaskService.createFromIssue(issueId),
    onSuccess: () => {
      invalidate();
      toast.success("Optimization task created");
    },
  });

  const assign = useMutation({
    mutationFn: (id: string) => seoIssueService.assign(id, "user-current", "You"),
    onSuccess: () => {
      invalidate();
      toast.success("Assigned to you");
    },
  });

  const relatedIssues = useMemo(() => issues.data?.items ?? [], [issues.data]);

  return (
    <MonitoringLayout
      title="Core Web Vitals"
      description="Field and lab performance signals against Google's budget thresholds, with the findings driving each metric."
      actions={
        <Button variant="outline" size="sm" onClick={() => vitals.refetch()}>
          <Gauge className="size-3.5" /> Refresh vitals
        </Button>
      }
    >
      <PageState isLoading={vitals.isLoading} isError={vitals.isError} onRetry={() => vitals.refetch()} isEmpty={!vitals.data?.length}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {vitals.data?.map((vital) => (
            <button
              key={vital.name}
              type="button"
              className="text-left"
              onClick={() => setExpanded(expanded === vital.name ? null : vital.name)}
            >
              <WebVitalCard vital={vital} />
            </button>
          ))}
        </div>
      </PageState>

      {expanded && vitals.data && (
        <div className="panel space-y-4 p-4">
          {(() => {
            const vital = vitals.data!.find((v) => v.name === expanded)!;
            const withinBudget = vital.value <= vital.budget;
            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{budgetLabel[vital.name] ?? vital.name} trend</p>
                    <p className="text-xs text-muted-foreground">
                      p75 {vital.p75}
                      {vital.unit} vs budget {vital.budget}
                      {vital.unit} —{" "}
                      <span className={withinBudget ? "text-success" : "text-critical"}>
                        {withinBudget ? "within budget" : "over budget"}
                      </span>
                    </p>
                  </div>
                  <ToneBadge tone={vital.rating === "good" ? "success" : vital.rating === "needs-improvement" ? "medium" : "critical"}>
                    {vital.rating.replace("-", " ")}
                  </ToneBadge>
                </div>
                <PerformanceTimeline data={vital.trend} metric="value" />
              </>
            );
          })()}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-2">
          <p className="text-sm font-semibold">Related performance findings</p>
          <PageState
            isLoading={issues.isLoading}
            isError={issues.isError}
            onRetry={() => issues.refetch()}
            isEmpty={relatedIssues.length === 0}
            emptyTitle="No performance findings"
            emptyDescription="Every crawled page currently satisfies the performance category checks."
          >
            <IssueExplorer issues={relatedIssues} selectedId={selectedIssue?.id} onSelect={setSelectedIssue} />
          </PageState>
        </div>

        {selectedIssue && (
          <InspectorPanel
            title={selectedIssue.title}
            subtitle={selectedIssue.url}
            onClose={() => setSelectedIssue(null)}
          >
            <div className="space-y-4">
              <ToneBadge tone={issueStatusTone[selectedIssue.status]} className="capitalize">
                {selectedIssue.status}
              </ToneBadge>
              <PropertyPanel
                rows={[
                  { label: "Description", value: selectedIssue.description },
                  { label: "Recommendation", value: selectedIssue.recommendation },
                  { label: "SEO impact", value: selectedIssue.seoImpact },
                  { label: "Effort", value: `${selectedIssue.effortHours}h` },
                  { label: "Occurrences", value: selectedIssue.occurrences },
                ]}
              />
              <div className="flex flex-wrap gap-1.5">
                <ActionButton size="sm" variant="outline" onAction={() => assign.mutateAsync(selectedIssue.id)}>
                  Assign to me
                </ActionButton>
                <ActionButton
                  size="sm"
                  variant="outline"
                  onAction={() => setStatus.mutateAsync({ id: selectedIssue.id, status: "in-progress" })}
                >
                  Mark in progress
                </ActionButton>
                <ActionButton
                  size="sm"
                  onAction={() => setStatus.mutateAsync({ id: selectedIssue.id, status: "resolved" })}
                >
                  Resolve
                </ActionButton>
                <ActionButton size="sm" variant="outline" onAction={() => recheck.mutateAsync(selectedIssue.id)}>
                  Recheck
                </ActionButton>
                <ActionButton size="sm" variant="ghost" onAction={() => createTask.mutateAsync(selectedIssue.id)}>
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
