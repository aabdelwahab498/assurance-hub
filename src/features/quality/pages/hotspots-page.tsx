import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataGrid, Drawer, FilterBar, PropertyPanel, ToneBadge, type DataGridColumn } from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatDateTime, relativeTime } from "@/shared/utils/format";
import type { QualityHotspot } from "@/services/quality/types";
import { qualityHotspotsQuery } from "../queries";

const ratingOptions = ["A", "B", "C", "D", "E"].map((v) => ({ label: `Rating ${v}`, value: v }));

const ratingTone: Record<QualityHotspot["maintainabilityRating"], "success" | "medium" | "high" | "critical"> = {
  A: "success",
  B: "success",
  C: "medium",
  D: "high",
  E: "critical",
};

export function QualityHotspotsPage() {
  const [open, setOpen] = useState<QualityHotspot | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { maintainabilityRating: "all", project: "all" },
    defaultSortBy: "issues",
    defaultSortDir: "desc",
    pageSize: 15,
  });

  const query = useQuery(qualityHotspotsQuery(params));

  const columns = useMemo<DataGridColumn<QualityHotspot>[]>(
    () => [
      {
        id: "file",
        header: "File",
        sortKey: "file",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-mono text-[12px] text-foreground">{row.file}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.project}</p>
          </div>
        ),
      },
      {
        id: "issues",
        header: "Issues",
        sortKey: "issues",
        align: "right",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.issues}</span>,
      },
      {
        id: "churn",
        header: "Churn",
        sortKey: "churn",
        align: "right",
        hideBelow: "md",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.churn}</span>,
      },
      {
        id: "complexity",
        header: "Complexity",
        sortKey: "complexity",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.complexity}</span>,
      },
      {
        id: "coverage",
        header: "Coverage",
        sortKey: "coverage",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.coverage}%</span>,
      },
      {
        id: "duplication",
        header: "Duplication",
        sortKey: "duplicationPercent",
        align: "right",
        hideBelow: "xl",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.duplicationPercent}%</span>,
      },
      {
        id: "rating",
        header: "Rating",
        sortKey: "maintainabilityRating",
        cell: (row) => <ToneBadge tone={ratingTone[row.maintainabilityRating]}>{row.maintainabilityRating}</ToneBadge>,
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Code hotspots"
      description="Files ranked by churn, complexity, coverage gaps and accumulated technical debt."
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No hotspots match the current filters"
        emptyDescription="Adjust the maintainability rating filter or search to widen the result set."
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search file or project…"
        toolbar={
          <FilterBar
            items={[
              {
                id: "maintainabilityRating",
                label: "Rating",
                value: String(filters.filters.maintainabilityRating),
                options: ratingOptions,
                onChange: (v) => filters.setFilter("maintainabilityRating", v),
              },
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
        title={open?.file ?? ""}
        description={open?.project}
        width={440}
      >
        {open && (
          <div className="space-y-4">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Maintainability", value: <ToneBadge tone={ratingTone[open.maintainabilityRating]}>{open.maintainabilityRating}</ToneBadge> },
                { label: "Open issues", value: open.issues },
                { label: "Churn (30d)", value: open.churn },
                { label: "Complexity", value: open.complexity },
                { label: "Coverage", value: `${open.coverage}%` },
                { label: "Duplication", value: `${open.duplicationPercent}%` },
                { label: "Last modified", value: formatDateTime(open.lastModifiedAt) },
              ]}
            />
            <div>
              <h3 className="mb-1 text-sm font-semibold">Drilldown</h3>
              <p className="text-xs text-muted-foreground">
                {open.file} was last touched {relativeTime(open.lastModifiedAt)} and currently carries {open.issues} open
                static-analysis issues against a complexity score of {open.complexity}. Prioritize refactoring if both
                churn and complexity remain elevated, since this combination is the strongest predictor of future
                defects.
              </p>
            </div>
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
