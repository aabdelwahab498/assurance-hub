import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ShieldOff, UserPlus, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  CodeViewer,
  CommentThread,
  DataGrid,
  DiffViewer,
  ErrorState,
  type DataGridColumn,
  LoadingState,
  MetricCard,
  MetricCardSkeleton,
  PriorityBadge,
  PropertyPanel,
  ToneBadge,
} from "@/shared/components";
import { ActionButton } from "@/shared/components";
import { Permission } from "@/shared/enums";
import { ManagementLayout } from "@/shared/layouts";
import { useEntityTable } from "@/shared/hooks";
import { relativeTime, titleCase } from "@/shared/utils/format";
import { approvalStatusTone } from "@/shared/utils/mappings";
import { aiRemediationService } from "@/services/ai-security";
import type { RemediationPlan } from "@/services/ai-security/types";
import type { ApprovalStatus } from "@/shared/enums";
import type { Comment } from "@/shared/types";
import { aiOverviewQuery, remediationPlanQuery, remediationPlansQuery } from "../queries";

function toDiff(plan: RemediationPlan) {
  const removed = plan.currentState.split(". ").filter(Boolean);
  const added = plan.recommendedActions.map((a) => `${a.title} — ${a.detail}`);
  return [
    ...removed.map((line) => ({ line, change: "removed" as const })),
    ...added.map((line) => ({ line, change: "added" as const })),
  ];
}

function PlanDetail({ id }: { id: string }) {
  const query = useQuery(remediationPlanQuery(id));
  const client = useQueryClient();
  const [comments, setComments] = useState<Comment[]>([]);

  if (query.isLoading) return <LoadingState label="Loading remediation plan…" />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;

  const plan = query.data;
  const implDone = plan.implementationChecklist.filter((c) => c.done).length;
  const testDone = plan.testingChecklist.filter((c) => c.done).length;

  const setApproval = async (status: ApprovalStatus) => {
    client.setQueryData(remediationPlanQuery(id).queryKey, (prev: RemediationPlan | undefined) =>
      prev ? { ...prev, approval: status } : prev,
    );
    try {
      await aiRemediationService.setApproval(id, status);
      client.invalidateQueries({ queryKey: ["ai-security", "remediation"] });
      toast.success(`Plan ${status === "approved" ? "applied" : status}`);
    } catch {
      toast.error("Could not update plan approval");
    }
  };

  const toggleItem = async (listId: "implementation" | "testing", itemId: string, done: boolean) => {
    client.setQueryData(remediationPlanQuery(id).queryKey, (prev: RemediationPlan | undefined) => {
      if (!prev) return prev;
      const key = listId === "implementation" ? "implementationChecklist" : "testingChecklist";
      return { ...prev, [key]: prev[key].map((item) => (item.id === itemId ? { ...item, done } : item)) };
    });
    try {
      await aiRemediationService.toggleChecklistItem(id, listId, itemId, done);
    } catch {
      toast.error("Could not update checklist item");
    }
  };

  const assignOwner = async (owner: string) => {
    // TODO: replace with POST /ai-security/remediation/{id}/assign once ASP.NET Core API is available.
    client.setQueryData(remediationPlanQuery(id).queryKey, (prev: RemediationPlan | undefined) =>
      prev ? { ...prev, developerNotes: `${prev.developerNotes}\nAssigned to ${owner}.` } : prev,
    );
    toast.success(`Assigned to ${owner}`);
  };

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">{plan.title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{plan.currentState}</p>
          </div>
          <ToneBadge tone={approvalStatusTone[plan.approval]}>{titleCase(plan.approval)}</ToneBadge>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <ActionButton size="sm" permission={Permission.FixApply} confirm={{ title: "Apply this fix?", description: "The remediation plan is marked approved and handed to the delivery pipeline.", actionLabel: "Apply fix" }} onAction={() => setApproval("approved")} disabled={plan.approval === "approved"} aria-label="Apply fix">
            <CheckCircle2 className="size-3.5" /> Apply fix
          </ActionButton>
          <Button size="sm" variant="outline" onClick={() => setApproval("pending")} disabled={plan.approval === "pending"} aria-label="Request review">
            <ShieldOff className="size-3.5" /> Request review
          </Button>
          <ActionButton size="sm" variant="outline" permission={Permission.FixApprove} onAction={() => setApproval("rejected")} disabled={plan.approval === "rejected"} aria-label="Dismiss fix">
            <XCircle className="size-3.5" /> Dismiss
          </ActionButton>
          <Button size="sm" variant="ghost" onClick={() => assignOwner(plan.recommendedActions[0]?.owner ?? "You")} aria-label="Assign owner">
            <UserPlus className="size-3.5" /> Assign owner
          </Button>
        </div>
      </section>

      <section className="panel p-4">
        <h3 className="mb-2 text-sm font-semibold">Diff / patch preview</h3>
        <DiffViewer lines={toDiff(plan)} />
      </section>

      <section className="panel p-4">
        <h3 className="mb-2 text-sm font-semibold">Affected files &amp; actions</h3>
        <ul className="space-y-2">
          {plan.recommendedActions.map((a) => (
            <li key={a.id} className="rounded-md border border-border p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium">{a.title}</p>
                <PriorityBadge priority={a.priority} />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">{a.detail}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">Owner: {a.owner}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel p-4">
        <h3 className="mb-2 text-sm font-semibold">Validation steps</h3>
        <p className="mb-2 text-[11px] text-muted-foreground">Implementation ({implDone}/{plan.implementationChecklist.length})</p>
        <Progress value={(implDone / plan.implementationChecklist.length) * 100} className="mb-3 h-1.5" />
        <ul className="mb-4 space-y-1.5">
          {plan.implementationChecklist.map((c) => (
            <li key={c.id} className="flex items-start gap-2">
              <Checkbox checked={c.done} aria-label={c.label} onCheckedChange={(v) => toggleItem("implementation", c.id, Boolean(v))} className="mt-0.5" />
              <span className={`text-xs ${c.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{c.label}</span>
            </li>
          ))}
        </ul>
        <p className="mb-2 text-[11px] text-muted-foreground">Testing ({testDone}/{plan.testingChecklist.length})</p>
        <Progress value={(testDone / plan.testingChecklist.length) * 100} className="mb-3 h-1.5" />
        <ul className="space-y-1.5">
          {plan.testingChecklist.map((c) => (
            <li key={c.id} className="flex items-start gap-2">
              <Checkbox checked={c.done} aria-label={c.label} onCheckedChange={(v) => toggleItem("testing", c.id, Boolean(v))} className="mt-0.5" />
              <span className={`text-xs ${c.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{c.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel p-4">
        <h3 className="mb-2 text-sm font-semibold">Developer &amp; security notes</h3>
        <CodeViewer value={`Developer notes:\n${plan.developerNotes}\n\nSecurity notes:\n${plan.securityNotes}`} language="text" readOnly />
      </section>

      <section className="panel p-4">
        <PropertyPanel
          columns={2}
          rows={[
            { label: "Verification status", value: titleCase(plan.verificationStatus) },
            { label: "Deployment readiness", value: `${plan.deploymentReadiness}%` },
            { label: "Updated", value: relativeTime(plan.updatedAt) },
          ]}
        />
      </section>

      <section className="panel p-4">
        <h3 className="mb-3 text-sm font-semibold">Comments</h3>
        <CommentThread
          comments={comments}
          currentUserName="You"
          onSubmit={(body) => {
            // TODO: replace with POST /ai-security/remediation/{id}/comments once ASP.NET Core API is available.
            setComments((prev) => [
              ...prev,
              {
                id: `c-${Date.now()}`,
                entityType: "remediation-plan",
                entityId: plan.id,
                authorId: "current-user",
                authorName: "You",
                body,
                mentions: [],
                attachmentIds: [],
                resolved: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            ]);
          }}
        />
      </section>
    </div>
  );
}

export function FixCenterPage() {
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const overview = useQuery(aiOverviewQuery());
  const table = useEntityTable<RemediationPlan>({
    key: "ai-security.remediation",
    fetcher: (params) => aiRemediationService.list(params),
    identify: (row) => row.id,
    columns: ["title", "approval", "verificationStatus"],
    defaultPageSize: 10,
  });

  const columns: DataGridColumn<RemediationPlan>[] = [
    {
      id: "title",
      header: "Fix",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.title}</p>
          <p className="truncate text-[11px] text-muted-foreground">{titleCase(row.verificationStatus)}</p>
        </div>
      ),
    },
    { id: "approval", header: "Status", cell: (row) => <ToneBadge tone={approvalStatusTone[row.approval]}>{titleCase(row.approval)}</ToneBadge> },
    { id: "readiness", header: "Readiness", align: "right", hideBelow: "md", cell: (row) => <span className="font-mono text-xs">{row.deploymentReadiness}%</span> },
    { id: "owner", header: "Owner", align: "right", hideBelow: "lg", cell: (row) => <span className="text-xs text-muted-foreground">{row.recommendedActions[0]?.owner ?? "Unassigned"}</span> },
  ];

  return (
    <ManagementLayout
      title="Fix Center"
      description="AI-generated remediation queue with diff preview, validation steps and approval workflow."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {overview.isLoading
          ? Array.from({ length: 4 }, (_, i) => <MetricCardSkeleton key={i} />)
          : overview.isError
            ? <ErrorState onRetry={() => overview.refetch()} className="col-span-full" />
            : overview.data?.metrics.slice(0, 4).map((m) => <MetricCard key={m.id} metric={m} />)}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <DataGrid
          columns={columns}
          rows={table.rows}
          rowKey={(row) => row.id}
          isLoading={table.isLoading}
          isError={table.isError}
          onRetry={() => table.refresh()}
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search fixes, owners, status…"
          page={table.page}
          pageSize={table.pageSize}
          total={table.total}
          onPageChange={table.setPage}
          onRowClick={(row) => setSelectedId(row.id)}
          emptyTitle="No fixes queued"
          emptyDescription="AI-generated remediation plans will appear here once investigations produce recommendations."
        />

        {selectedId ? (
          <PlanDetail id={selectedId} />
        ) : (
          <div className="panel p-8 text-center text-sm text-muted-foreground">
            Select a fix from the queue to review the diff, validation steps and activity.
          </div>
        )}
      </div>

      {overview.data && (
        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold">Activity feed</h2>
          <ul className="divide-y divide-border">
            {overview.data.recentActivity.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <span className="truncate">
                  <span className="font-medium text-foreground">{a.actor}</span>{" "}
                  <span className="text-muted-foreground">{a.action}</span>{" "}
                  <span className="font-mono text-foreground">{a.target}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">{relativeTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ManagementLayout>
  );
}
