import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, XCircle } from "lucide-react";
import { DataGrid, ConfirmationDialog, ToneBadge, type DataGridColumn } from "@/shared/components";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEntityTable } from "@/shared/hooks";
import { Permission } from "@/shared/enums";
import { formatDateTime, titleCase } from "@/shared/utils/format";
import type { TokenTone } from "@/shared/utils/mappings";
import { settingApprovalService } from "@/services/platform-settings";
import type { ApprovalRequest, SettingApprovalStatus } from "@/services/platform-settings";
import { usePlatformOptional } from "@/shared/contexts";

const statusTone: Record<SettingApprovalStatus, TokenTone> = {
  pending: "medium",
  approved: "success",
  rejected: "critical",
};

export function ApprovalsPage() {
  const platform = usePlatformOptional();
  const canManage = !platform || platform.can(Permission.SettingsManage);
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ request: ApprovalRequest; action: "approve" | "reject" } | null>(null);
  const [reason, setReason] = useState("");

  const table = useEntityTable<ApprovalRequest>({
    key: "settings.approvals",
    fetcher: (params) => settingApprovalService.list(params),
    identify: (row) => row.id,
    columns: ["area", "summary", "requestedBy", "requestedAt", "status"],
    defaultSort: { field: "requestedAt", direction: "desc" },
    defaultFilters: { status: "all" },
  });

  const review = useMutation({
    mutationFn: ({ request, action, reason: reviewReason }: { request: ApprovalRequest; action: "approve" | "reject"; reason: string }) =>
      action === "approve" ? settingApprovalService.approve(request.id, reviewReason) : settingApprovalService.reject(request.id, reviewReason),
    onSuccess: (_updated, vars) => {
      toast.success(vars.action === "approve" ? "Change approved" : "Change rejected");
      queryClient.invalidateQueries({ queryKey: ["settings.approvals"] });
      table.refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to submit review"),
  });

  const openDialog = (request: ApprovalRequest, action: "approve" | "reject") => {
    setReason("");
    setDialog({ request, action });
  };

  const confirmReview = async () => {
    if (!dialog) return;
    if (!reason.trim()) {
      toast.error("A reason is required to submit this review.");
      return;
    }
    await review.mutateAsync({ request: dialog.request, action: dialog.action, reason: reason.trim() });
    setDialog(null);
  };

  const columns = useMemo<DataGridColumn<ApprovalRequest>[]>(
    () => [
      { id: "area", header: "Area", sortKey: "area", cell: (r) => <ToneBadge tone="muted">{r.area}</ToneBadge> },
      {
        id: "summary",
        header: "Change",
        cell: (r) => (
          <div>
            <p className="font-medium text-foreground">{r.summary}</p>
            {r.reason && <p className="mt-0.5 text-xs text-muted-foreground">Reviewer note: {r.reason}</p>}
          </div>
        ),
      },
      { id: "requestedBy", header: "Requested by", sortKey: "requestedBy", cell: (r) => r.requestedBy },
      { id: "requestedAt", header: "Requested", sortKey: "requestedAt", align: "right", hideBelow: "md", cell: (r) => formatDateTime(r.requestedAt) },
      { id: "status", header: "Status", cell: (r) => <ToneBadge tone={statusTone[r.status]}>{titleCase(r.status)}</ToneBadge> },
    ],
    [],
  );

  return (
    <>
      <DataGrid
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        isError={table.isError}
        onRetry={() => table.refresh()}
        emptyTitle="No approval requests"
        emptyDescription="Setting-change requests awaiting review will appear here."
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search approvals…"
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSortChange={table.toggleSort}
        page={table.page}
        pageSize={table.pageSize}
        total={table.total}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        hiddenColumns={table.hiddenColumns}
        onToggleColumn={table.toggleColumn}
        rowActions={(r) =>
          r.status === "pending" ? (
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" disabled={!canManage} onClick={() => openDialog(r, "approve")}>
                <CheckCircle2 className="size-3.5 text-success" />
              </Button>
              <Button size="sm" variant="ghost" disabled={!canManage} onClick={() => openDialog(r, "reject")}>
                <XCircle className="size-3.5 text-critical" />
              </Button>
            </div>
          ) : null
        }
      />

      <ConfirmationDialog
        open={!!dialog}
        onOpenChange={(open) => !open && setDialog(null)}
        title={dialog?.action === "approve" ? `Approve "${dialog.request.summary}"?` : `Reject "${dialog?.request.summary}"?`}
        description="A reason is required and will be recorded on the audit trail."
        confirmLabel={dialog?.action === "approve" ? "Approve" : "Reject"}
        destructive={dialog?.action === "reject"}
        onConfirm={confirmReview}
      >
        <div className="space-y-1.5">
          <Label htmlFor="review-reason">Reason</Label>
          <Textarea
            id="review-reason"
            rows={3}
            placeholder="Explain the decision…"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </ConfirmationDialog>
    </>
  );
}
