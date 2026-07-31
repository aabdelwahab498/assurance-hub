import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DataGrid,
  Drawer,
  FilterBar,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatDateTime, relativeTime, titleCase } from "@/shared/utils/format";
import { IssueStatus } from "@/shared/enums";
import type { RemediationTask } from "@/services/security/types";
import { remediationService } from "@/services/security";
import { remediationQuery } from "../queries";

const statusOptions = Object.values(IssueStatus).map((v) => ({ label: titleCase(v), value: v }));
const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: titleCase(v), value: v }));
const effortOptions = ["trivial", "low", "medium", "high"].map((v) => ({ label: titleCase(v), value: v }));

export function RemediationPage() {
  const client = useQueryClient();
  const [open, setOpen] = useState<RemediationTask | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { status: "all", severity: "all", effort: "all" },
    defaultSortBy: "dueAt",
    defaultSortDir: "asc",
    pageSize: 12,
  });

  const query = useQuery(remediationQuery(params));
  const queryKey = ["security", "remediation", params];

  function updateStatus(task: RemediationTask, status: string) {
    remediationService
      .updateStatus(task.id, status as RemediationTask["status"])
      .then((updated) => {
        client.setQueryData<typeof query.data>(queryKey, (prev) =>
          prev ? { ...prev, items: prev.items.map((t) => (t.id === updated.id ? updated : t)) } : prev,
        );
        if (open?.id === updated.id) setOpen(updated);
        toast.success(`${task.title} moved to ${titleCase(status)}.`);
      })
      .catch(() => toast.error("Could not update remediation status."));
  }

  function toggleItem(task: RemediationTask, itemId: string, done: boolean) {
    remediationService
      .toggleChecklistItem(task.id, itemId, done)
      .then((updated) => {
        client.setQueryData<typeof query.data>(queryKey, (prev) =>
          prev ? { ...prev, items: prev.items.map((t) => (t.id === updated.id ? updated : t)) } : prev,
        );
        setOpen(updated);
      })
      .catch(() => toast.error("Could not update checklist item."));
  }

  const columns = useMemo<DataGridColumn<RemediationTask>[]>(
    () => [
      {
        id: "title",
        header: "Task",
        sortKey: "title",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.findingKey}</p>
          </div>
        ),
      },
      { id: "severity", header: "Severity", sortKey: "severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "owner", header: "Owner", hideBelow: "md", cell: (row) => <span className="text-xs">{row.assignee ?? "Unassigned"}</span> },
      { id: "effort", header: "Effort", hideBelow: "lg", cell: (row) => <ToneBadge tone="muted">{titleCase(row.effort)}</ToneBadge> },
      {
        id: "progress",
        header: "Progress",
        width: "140px",
        cell: (row) => (
          <div className="space-y-1">
            <Progress value={row.progress} className="h-1.5" />
            <p className="text-[10px] text-muted-foreground">{row.progress}%</p>
          </div>
        ),
      },
      {
        id: "sla",
        header: "SLA",
        align: "right",
        hideBelow: "lg",
        cell: (row) => (
          <div className="text-right">
            {row.slaBreached && <ToneBadge tone="critical">Breached</ToneBadge>}
            {row.dueAt && <p className="mt-1 text-[10px] text-muted-foreground">Due {relativeTime(row.dueAt)}</p>}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        width: "170px",
        cell: (row) => (
          <Select value={row.status} onValueChange={(v) => updateStatus(row, v)}>
            <SelectTrigger className="h-7 text-xs" onClick={(e) => e.stopPropagation()} aria-label={`Status for ${row.title}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent onClick={(e) => e.stopPropagation()}>
              {statusOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ),
      },
    ],
    [query.data],
  );

  return (
    <ManagementLayout
      title="Remediation"
      description="Track remediation tasks with owners, SLAs and verification checklists."
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No remediation tasks match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search tasks, owners…"
        toolbar={
          <FilterBar
            items={[
              { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
              { id: "severity", label: "Severity", value: String(filters.filters.severity), options: severityOptions, onChange: (v) => filters.setFilter("severity", v) },
              { id: "effort", label: "Effort", value: String(filters.filters.effort), options: effortOptions, onChange: (v) => filters.setFilter("effort", v) },
            ]}
            onReset={filters.reset}
          />
        }
        sortBy={sorting.sortBy}
        sortDir={sorting.sortDir}
        onSortChange={sorting.toggle}
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={query.data?.total ?? 0}
        onPageChange={pagination.setPage}
        onRowClick={setOpen}
      />

      <Drawer
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.title ?? ""}
        description={open?.findingKey}
        width={480}
      >
        {open && (
          <div className="space-y-4">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Owner", value: open.assignee ?? "Unassigned" },
                { label: "Effort", value: titleCase(open.effort) },
                { label: "Due", value: open.dueAt ? formatDateTime(open.dueAt) : "—" },
                { label: "SLA", value: open.slaBreached ? <ToneBadge tone="critical">Breached</ToneBadge> : <ToneBadge tone="success">On track</ToneBadge> },
              ]}
            />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Checklist</h3>
              <ul className="space-y-2">
                {open.checklist.map((c) => (
                  <li key={c.id} className="flex items-start gap-2">
                    <Checkbox
                      checked={c.done}
                      aria-label={c.label}
                      className="mt-0.5"
                      onCheckedChange={(v) => toggleItem(open, c.id, Boolean(v))}
                    />
                    <span className={`text-xs ${c.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
