import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { Progress } from "@/components/ui/progress";
import { PageState } from "@/shared/components";
import { DeploymentChecklist } from "@/shared/components/release";
import { deploymentChecklistService } from "@/services/release";
import { checklistProgressQuery, checklistQuery, currentAssessmentQuery } from "../queries";

export function ChecklistPage() {
  const client = useQueryClient();
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const items = useQuery({ ...checklistQuery(id), enabled: Boolean(id) });
  const progress = useQuery({ ...checklistProgressQuery(id), enabled: Boolean(id) });

  const percent = progress.data?.total ? Math.round((progress.data.completed / progress.data.total) * 100) : 0;

  return (
    <ManagementLayout
      title="Deployment Checklist"
      description="Pre-deployment, deployment and post-deployment tasks that must be signed off before go-live."
      toolbar={
        <div className="panel p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Checklist completion</span>
            <span className="font-mono tabular-nums">
              {progress.data?.completed ?? 0}/{progress.data?.total ?? 0} · {percent}%
            </span>
          </div>
          <Progress value={percent} className="mt-2 h-1.5" />
          <p className="mt-2 text-xs text-muted-foreground">
            {progress.data?.blocking ?? 0} required item(s) still outstanding.
          </p>
        </div>
      }
    >
      <PageState
        isLoading={items.isLoading}
        isError={items.isError}
        error={items.error}
        onRetry={() => items.refetch()}
        isEmpty={(items.data?.length ?? 0) === 0}
        emptyTitle="No checklist items"
        emptyDescription="No deployment checklist items are defined for this assessment yet."
      >
        <DeploymentChecklist
          items={items.data ?? []}
          onToggle={(item, checked) =>
            deploymentChecklistService
              .toggle(item.id, checked ? "pass" : "pending")
              .then(() => client.invalidateQueries({ queryKey: ["release", "checklist", id] }))
          }
        />
      </PageState>
    </ManagementLayout>
  );
}
