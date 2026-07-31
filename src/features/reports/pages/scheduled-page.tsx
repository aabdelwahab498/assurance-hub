import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DataGrid,
  ConfirmationDialog,
  PageState,
  type DataGridColumn,
} from "@/shared/components";
import { useEntityTable } from "@/shared/hooks";
import { downloadBlob, toCsvBlob } from "@/shared/utils/file";
import { formatDateTime, titleCase } from "@/shared/utils/format";
import { Permission } from "@/shared/enums";
import { scheduledReportService } from "@/services/reports";
import type { ScheduledReport, ScheduledReportDraft } from "@/services/reports/types";
import { reportCatalogueQuery } from "../queries";
import { ScheduledReportDialog } from "./scheduled-report-dialog";

export function ScheduledReportsPage() {
  const qc = useQueryClient();
  const catalogue = useQuery(reportCatalogueQuery());
  const table = useEntityTable<ScheduledReport>({
    key: "reports.scheduled",
    fetcher: (params) => scheduledReportService.list(params),
    identify: (row) => row.id,
    columns: ["reportName", "frequency", "format", "recipients", "nextRunAt", "enabled"],
    defaultPageSize: 10,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduledReport | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduledReport | undefined>();

  const invalidate = () => qc.invalidateQueries({ queryKey: ["reports", "scheduled"] });

  const save = async (draft: ScheduledReportDraft) => {
    if (editing) {
      await scheduledReportService.update(editing.id, draft);
      toast.success("Schedule updated");
    } else {
      await scheduledReportService.create(draft);
      toast.success("Schedule created");
    }
    await invalidate();
  };

  const toggleEnabled = async (row: ScheduledReport, enabled: boolean) => {
    try {
      await scheduledReportService.setEnabled(row.id, enabled);
      await invalidate();
      toast.success(`${row.reportName} ${enabled ? "enabled" : "disabled"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update schedule");
    }
  };

  const removeOne = async (id: string) => {
    await scheduledReportService.remove(id);
    await invalidate();
    table.clearSelection();
  };

  const bulkDelete = async (ids: string[]) => {
    try {
      await Promise.all(ids.map((id) => scheduledReportService.remove(id)));
      await invalidate();
      table.clearSelection();
      toast.success(`${ids.length} schedule(s) deleted`);
    } catch {
      toast.error("Failed to delete some schedules");
    }
  };

  const bulkSetEnabled = async (ids: string[], enabled: boolean) => {
    try {
      await Promise.all(ids.map((id) => scheduledReportService.setEnabled(id, enabled)));
      await invalidate();
      table.clearSelection();
      toast.success(`${ids.length} schedule(s) ${enabled ? "enabled" : "disabled"}`);
    } catch {
      toast.error("Failed to update some schedules");
    }
  };

  const exportCsv = () => {
    const blob = toCsvBlob(
      table.rows.map((r) => ({
        report: r.reportName,
        frequency: r.frequency,
        cron: r.cron,
        format: r.format,
        recipients: r.recipients.join("; "),
        enabled: r.enabled,
        nextRunAt: r.nextRunAt,
      })),
      [
        { key: "report", header: "Report" },
        { key: "frequency", header: "Frequency" },
        { key: "cron", header: "Cron" },
        { key: "format", header: "Format" },
        { key: "recipients", header: "Recipients" },
        { key: "enabled", header: "Enabled" },
        { key: "nextRunAt", header: "Next run" },
      ],
    );
    downloadBlob(blob, "scheduled-reports.csv");
  };

  const columns: DataGridColumn<ScheduledReport>[] = [
    {
      id: "reportName",
      header: "Report",
      sortKey: "reportName",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.reportName}</p>
          <p className="truncate text-[11px] text-muted-foreground">{row.cron}</p>
        </div>
      ),
    },
    { id: "frequency", header: "Frequency", sortKey: "frequency", cell: (row) => titleCase(row.frequency) },
    { id: "format", header: "Format", cell: (row) => <span className="uppercase">{row.format}</span> },
    {
      id: "recipients",
      header: "Recipients",
      hideBelow: "lg",
      cell: (row) => <span className="text-xs text-muted-foreground">{row.recipients.join(", ")}</span>,
    },
    {
      id: "nextRunAt",
      header: "Next run",
      sortKey: "nextRunAt",
      hideBelow: "md",
      cell: (row) => <span className="font-mono text-xs">{formatDateTime(row.nextRunAt)}</span>,
    },
    {
      id: "enabled",
      header: "Enabled",
      align: "right",
      cell: (row) => (
        <Switch
          checked={row.enabled}
          onCheckedChange={(v) => toggleEnabled(row, v)}
          aria-label={`Toggle ${row.reportName}`}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-3.5" /> New schedule
        </Button>
      </div>

      <PageState
        isLoading={table.isLoading}
        isError={table.isError}
        error={table.error}
        onRetry={() => table.refresh()}
        permission={Permission.ReportRead}
        isEmpty={false}
        skeleton="rows"
      >
        <DataGrid
          columns={columns}
          rows={table.rows}
          rowKey={(r) => r.id}
          isLoading={table.isLoading}
          isFetching={table.isFetching}
          isError={table.isError}
          onRetry={() => table.refresh()}
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search scheduled reports…"
          sortBy={table.sortBy}
          sortDir={table.sortDir}
          onSortChange={table.toggleSort}
          selectable
          selected={table.selected}
          onSelectedChange={table.setSelected}
          bulkActions={(selected) => (
            <>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => bulkSetEnabled(selected, true)}>
                Enable
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => bulkSetEnabled(selected, false)}>
                Disable
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs text-critical" onClick={() => bulkDelete(selected)}>
                Delete
              </Button>
            </>
          )}
          page={table.page}
          pageSize={table.pageSize}
          total={table.total}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
          hiddenColumns={table.hiddenColumns}
          onToggleColumn={table.toggleColumn}
          onExportCsv={exportCsv}
          rowActions={(row) => (
            <div className="flex justify-end gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={`Edit ${row.reportName}`}
                onClick={() => {
                  setEditing(row);
                  setDialogOpen(true);
                }}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-critical"
                aria-label={`Delete ${row.reportName}`}
                onClick={() => setDeleteTarget(row)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
          emptyTitle="No scheduled reports"
          emptyDescription="Create a schedule to deliver reports automatically."
          emptyAction={
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="size-3.5" /> New schedule
            </Button>
          }
        />
      </PageState>

      <ScheduledReportDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        schedule={editing}
        reports={catalogue.data ?? []}
        onSubmit={save}
      />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(undefined)}
        title="Delete scheduled report?"
        description={`"${deleteTarget?.reportName}" will no longer be delivered automatically.`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await removeOne(deleteTarget.id);
          setDeleteTarget(undefined);
        }}
      />
    </div>
  );
}
