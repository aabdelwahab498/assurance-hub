import { useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataGrid, ToneBadge, type DataGridColumn } from "@/shared/components";
import { useEntityTable } from "@/shared/hooks";
import { downloadBlob, toCsvBlob } from "@/shared/utils/file";
import { formatDateTime } from "@/shared/utils/format";
import type { AuditLog } from "@/shared/types";
import { auditLogService } from "@/services/platform-settings";

const outcomeTone = {
  success: "success",
  failure: "critical",
} as const;

export function AuditPage() {
  const table = useEntityTable<AuditLog>({
    key: "settings.audit-log",
    fetcher: (params) => auditLogService.list(params),
    identify: (row) => row.id,
    columns: ["actorName", "action", "entityType", "outcome", "ipAddress", "createdAt"],
    defaultSort: { field: "createdAt", direction: "desc" },
    defaultFilters: { outcome: "all" },
  });

  const columns = useMemo<DataGridColumn<AuditLog>[]>(
    () => [
      { id: "actorName", header: "Actor", sortKey: "actorName", cell: (r) => <span className="font-medium text-foreground">{r.actorName}</span> },
      { id: "action", header: "Action", sortKey: "action", cell: (r) => <span className="font-mono text-xs">{r.action}</span> },
      { id: "entityType", header: "Entity", sortKey: "entityType", cell: (r) => `${r.entityType}${r.entityId ? ` · ${r.entityId}` : ""}` },
      { id: "outcome", header: "Outcome", cell: (r) => <ToneBadge tone={outcomeTone[r.outcome]}>{r.outcome === "success" ? "Success" : "Failure"}</ToneBadge> },
      { id: "ipAddress", header: "IP address", hideBelow: "lg", cell: (r) => r.ipAddress ?? "—" },
      { id: "createdAt", header: "When", sortKey: "createdAt", align: "right", cell: (r) => formatDateTime(r.createdAt) },
    ],
    [],
  );

  const onExportCsv = () => {
    downloadBlob(
      toCsvBlob(
        table.rows.map((r) => ({
          actor: r.actorName,
          action: r.action,
          entityType: r.entityType,
          entityId: r.entityId ?? "",
          outcome: r.outcome,
          ipAddress: r.ipAddress ?? "",
          createdAt: r.createdAt,
        })),
        [
          { key: "actor", header: "Actor" },
          { key: "action", header: "Action" },
          { key: "entityType", header: "Entity type" },
          { key: "entityId", header: "Entity ID" },
          { key: "outcome", header: "Outcome" },
          { key: "ipAddress", header: "IP address" },
          { key: "createdAt", header: "When" },
        ],
      ),
      "audit-history.csv",
    );
  };

  return (
    <DataGrid
      columns={columns}
      rows={table.rows}
      rowKey={(r) => r.id}
      isLoading={table.isLoading}
      isFetching={table.isFetching}
      isError={table.isError}
      onRetry={() => table.refresh()}
      emptyTitle="No audit events found"
      emptyDescription="Audit events across the workspace will appear here."
      search={table.search}
      onSearchChange={table.setSearch}
      searchPlaceholder="Search audit history…"
      toolbar={
        <Select value={(table.filters.outcome as string) ?? "all"} onValueChange={(v) => table.setFilter("outcome", v)}>
          <SelectTrigger className="h-9 w-[160px] text-xs">
            <SelectValue placeholder="Outcome" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All outcomes</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="failure">Failure</SelectItem>
          </SelectContent>
        </Select>
      }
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
      onExportCsv={onExportCsv}
    />
  );
}
