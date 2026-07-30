import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";

export interface DataGridColumn<T> {
  id: string;
  header: string;
  sortKey?: string;
  align?: "left" | "right";
  width?: string;
  cell: (row: T) => ReactNode;
  hideBelow?: "sm" | "md" | "lg" | "xl";
}

export interface DataGridProps<T> {
  columns: DataGridColumn<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;

  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  toolbar?: ReactNode;

  sortBy?: string;
  sortDir?: "asc" | "desc";
  onSortChange?: (key: string) => void;

  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  bulkActions?: (selected: string[]) => ReactNode;

  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;

  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => ReactNode;
}

const hideClass = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
} as const;

export function DataGrid<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  isError,
  onRetry,
  emptyTitle = "Nothing to show yet",
  emptyDescription = "Adjust your filters or create the first record.",
  emptyAction,
  search,
  onSearchChange,
  searchPlaceholder = "Search…",
  toolbar,
  sortBy,
  sortDir,
  onSortChange,
  selectable,
  selected = [],
  onSelectedChange,
  bulkActions,
  page = 1,
  pageSize = 10,
  total = 0,
  onPageChange,
  onRowClick,
  rowActions,
}: DataGridProps<T>) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const ids = (rows ?? []).map(rowKey);
  const allSelected = ids.length > 0 && ids.every((id) => selected.includes(id));

  const toggleAll = () => {
    if (!onSelectedChange) return;
    onSelectedChange(allSelected ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  };

  const toggleOne = (id: string) => {
    if (!onSelectedChange) return;
    onSelectedChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  };

  return (
    <div className="panel overflow-hidden">
      {(onSearchChange || toolbar) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          {onSearchChange && (
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 pl-8"
              />
            </div>
          )}
          {toolbar}
        </div>
      )}

      {selectable && selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-accent/40 px-3 py-2">
          <span className="text-xs font-medium text-foreground">{selected.length} selected</span>
          <div className="flex flex-wrap items-center gap-2">{bulkActions?.(selected)}</div>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7 text-xs"
            onClick={() => onSelectedChange?.([])}
          >
            Clear
          </Button>
        </div>
      )}

      {isError ? (
        <ErrorState onRetry={onRetry} />
      ) : isLoading ? (
        <LoadingRows rows={6} columns={Math.min(columns.length, 6)} />
      ) : !rows || rows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {selectable && (
                  <TableHead className="w-9">
                    <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                  </TableHead>
                )}
                {columns.map((col) => {
                  const active = sortBy === col.sortKey;
                  const Icon = !active ? ChevronsUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
                  return (
                    <TableHead
                      key={col.id}
                      style={col.width ? { width: col.width } : undefined}
                      className={cn(
                        "whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.1em]",
                        col.align === "right" && "text-right",
                        col.hideBelow && hideClass[col.hideBelow],
                      )}
                    >
                      {col.sortKey && onSortChange ? (
                        <button
                          onClick={() => onSortChange(col.sortKey!)}
                          className={cn(
                            "inline-flex items-center gap-1 transition-colors hover:text-foreground",
                            active && "text-foreground",
                          )}
                        >
                          {col.header}
                          <Icon className="size-3" />
                        </button>
                      ) : (
                        col.header
                      )}
                    </TableHead>
                  );
                })}
                {rowActions && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const id = rowKey(row);
                return (
                  <TableRow
                    key={id}
                    data-state={selected.includes(id) ? "selected" : undefined}
                    className={cn(onRowClick && "cursor-pointer")}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {selectable && (
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected.includes(id)}
                          onCheckedChange={() => toggleOne(id)}
                          aria-label="Select row"
                        />
                      </TableCell>
                    )}
                    {columns.map((col) => (
                      <TableCell
                        key={col.id}
                        className={cn(
                          "align-middle",
                          col.align === "right" && "text-right",
                          col.hideBelow && hideClass[col.hideBelow],
                        )}
                      >
                        {col.cell(row)}
                      </TableCell>
                    ))}
                    {rowActions && (
                      <TableCell onClick={(e) => e.stopPropagation()} className="text-right">
                        {rowActions(row)}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {onPageChange && !isLoading && !isError && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2.5">
          <p className="font-mono text-xs text-muted-foreground">
            {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span className="px-2 font-mono text-xs text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
