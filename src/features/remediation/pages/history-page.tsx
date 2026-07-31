import { useMemo, useState } from "react";
import { Download, FileJson } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DataGrid, Drawer, FilterBar, PageHeader, PropertyPanel, ToneBadge, type DataGridColumn } from "@/shared/components";
import { useEntityTable } from "@/shared/hooks";
import { downloadBlob, toCsvBlob, toJsonBlob } from "@/shared/utils/file";
import { formatDateTime, titleCase } from "@/shared/utils/format";
import type { TokenTone } from "@/shared/utils/mappings";
import { remediationHistoryService } from "@/services/remediation";
import type { RemediationHistoryEntry } from "@/services/remediation/types";

const outcomeTone: Record<RemediationHistoryEntry["outcome"], TokenTone> = {
  success: "success",
  reverted: "warning",
  rejected: "critical",
};

export function HistoryPage() {
  const [detail, setDetail] = useState<RemediationHistoryEntry | undefined>();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const table = useEntityTable<RemediationHistoryEntry>({
    key: "remediation.history",
    fetcher: (params) => remediationHistoryService.list(params),
    identify: (row) => row.id,
    columns: ["at", "actor", "action", "findingTitle", "outcome", "note"],
    defaultSort: { field: "at", direction: "desc" },
    defaultFilters: { action: "all", actor: "all", outcome: "all" },
  });

  const actionOptions = useMemo(
    () => Array.from(new Set(table.rows.map((r) => r.action))).map((v) => ({ value: v, label: titleCase(v) })),
    [table.rows],
  );
  const actorOptions = useMemo(
    () => Array.from(new Set(table.rows.map((r) => r.actor))).map((v) => ({ value: v, label: v })),
    [table.rows],
  );

  const filteredRows = useMemo(
    () =>
      table.rows.filter((row) => {
        if (dateFrom && new Date(row.at) < new Date(dateFrom)) return false;
        if (dateTo && new Date(row.at) > new Date(`${dateTo}T23:59:59`)) return false;
        return true;
      }),
    [table.rows, dateFrom, dateTo],
  );

  const columns: DataGridColumn<RemediationHistoryEntry>[] = [
    {
      id: "at",
      header: "Timestamp",
      sortKey: "at",
      cell: (row) => <span className="font-mono text-xs">{formatDateTime(row.at)}</span>,
    },
    { id: "actor", header: "Actor", sortKey: "actor", cell: (row) => <span className="font-medium">{row.actor}</span> },
    { id: "action", header: "Action", cell: (row) => <span className="font-mono text-xs">{row.action}</span> },
    {
      id: "findingTitle",
      header: "Finding",
      cell: (row) => <span className="truncate">{row.findingTitle}</span>,
    },
    {
      id: "outcome",
      header: "Outcome",
      cell: (row) => <ToneBadge tone={outcomeTone[row.outcome]}>{titleCase(row.outcome)}</ToneBadge>,
    },
    {
      id: "note",
      header: "Notes",
      hideBelow: "lg",
      cell: (row) => <span className="truncate text-xs text-muted-foreground">{row.note ?? "—"}</span>,
    },
  ];

  const exportRows = (rows: RemediationHistoryEntry[]) =>
    rows.map((r) => ({
      timestamp: r.at,
      actor: r.actor,
      action: r.action,
      finding: r.findingTitle,
      outcome: r.outcome,
      notes: r.note ?? "",
    }));

  const onExportCsv = () => {
    downloadBlob(
      toCsvBlob(exportRows(filteredRows), [
        { key: "timestamp", header: "Timestamp" },
        { key: "actor", header: "Actor" },
        { key: "action", header: "Action" },
        { key: "finding", header: "Finding" },
        { key: "outcome", header: "Outcome" },
        { key: "notes", header: "Notes" },
      ]),
      "remediation-history.csv",
    );
  };

  const onExportJson = () => {
    downloadBlob(toJsonBlob(exportRows(filteredRows)), "remediation-history.json");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Remediation History"
        description="Full audit trail of every AI-assisted remediation action across the workspace."
      />

      <DataGrid
        columns={columns}
        rows={filteredRows}
        rowKey={(r) => r.id}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        isError={table.isError}
        onRetry={() => table.refresh()}
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search history…"
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <FilterBar
              items={[
                {
                  id: "action",
                  label: "Action",
                  value: (table.filters.action as string) ?? "all",
                  options: actionOptions,
                  onChange: (v) => table.setFilter("action", v),
                },
                {
                  id: "actor",
                  label: "Actor",
                  value: (table.filters.actor as string) ?? "all",
                  options: actorOptions,
                  onChange: (v) => table.setFilter("actor", v),
                },
                {
                  id: "outcome",
                  label: "Outcome",
                  value: (table.filters.outcome as string) ?? "all",
                  options: [
                    { value: "success", label: "Success" },
                    { value: "reverted", label: "Reverted" },
                    { value: "rejected", label: "Rejected" },
                  ],
                  onChange: (v) => table.setFilter("outcome", v),
                },
              ]}
              onReset={() => {
                table.resetFilters();
                setDateFrom("");
                setDateTo("");
              }}
            />
            <div className="flex items-center gap-1.5">
              <Label htmlFor="history-from" className="text-[11px] text-muted-foreground">
                From
              </Label>
              <Input
                id="history-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 w-[150px] text-xs"
              />
              <Label htmlFor="history-to" className="text-[11px] text-muted-foreground">
                To
              </Label>
              <Input
                id="history-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 w-[150px] text-xs"
              />
            </div>
            <Button variant="outline" size="sm" className="h-9" onClick={onExportCsv}>
              <Download className="size-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" className="h-9" onClick={onExportJson}>
              <FileJson className="size-3.5" /> JSON
            </Button>
          </div>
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
        onRowClick={(row) => setDetail(row)}
        emptyTitle="No history entries found"
        emptyDescription="Remediation actions across every module will appear here as they happen."
      />

      <Drawer
        open={Boolean(detail)}
        onOpenChange={(open) => !open && setDetail(undefined)}
        title={detail?.findingTitle ?? "History entry"}
        description={detail ? `${detail.action} · ${formatDateTime(detail.at)}` : undefined}
        width={480}
      >
        {detail && (
          <div className="space-y-4">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Actor", value: detail.actor },
                { label: "Action", value: detail.action },
                { label: "Timestamp", value: formatDateTime(detail.at) },
                { label: "Outcome", value: <ToneBadge tone={outcomeTone[detail.outcome]}>{titleCase(detail.outcome)}</ToneBadge> },
                { label: "Finding", value: detail.findingTitle },
              ]}
            />
            <div>
              <p className="mb-1.5 text-xs font-semibold text-foreground">Notes</p>
              <p className="text-xs text-muted-foreground">{detail.note ?? "No notes were recorded for this action."}</p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
