import { useCallback, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Columns3,
  Download,
  Loader2,
  Search,
} from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

  /** Background refetch indicator (keeps previous rows visible). */
  isFetching?: boolean;
  /** Column visibility — ids of hidden columns plus a toggle callback. */
  hiddenColumns?: string[];
  onToggleColumn?: (id: string) => void;
  /** Enables drag-to-resize on header cells. */
  resizable?: boolean;
  columnWidths?: Record<string, number>;
  onColumnResize?: (id: string, width: number) => void;
  /** Export handlers. CSV runs client-side; XLSX is queued server-side. */
  onExportCsv?: () => void | Promise<unknown>;
  onExportXlsx?: () => void | Promise<unknown>;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  /** Saved views / advanced search slot rendered under the toolbar. */
  filterBar?: ReactNode;
  caption?: string;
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
  isFetching,
  hiddenColumns = [],
  onToggleColumn,
  resizable,
  columnWidths = {},
  onColumnResize,
  onExportCsv,
  onExportXlsx,
  pageSizeOptions = [10, 25, 50, 100],
  onPageSizeChange,
  filterBar,
  caption,
}: DataGridProps<T>) {
  const [exporting, setExporting] = useState(false);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const allColumns = columns;
  const visibleCols = allColumns.filter((c) => !hiddenColumns.includes(c.id));

  const startResize = useCallback(
    (id: string, event: React.PointerEvent<HTMLSpanElement>) => {
      if (!onColumnResize) return;
      event.preventDefault();
      event.stopPropagation();
      const startX = event.clientX;
      const th = (event.currentTarget.parentElement as HTMLElement | null)?.getBoundingClientRect();
      const startWidth = columnWidths[id] ?? th?.width ?? 160;
      const move = (e: PointerEvent) =>
        onColumnResize(id, Math.max(80, Math.round(startWidth + e.clientX - startX)));
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    },
    [columnWidths, onColumnResize],
  );

  const onRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: T) => {
    const target = event.currentTarget;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      (target.nextElementSibling as HTMLElement | null)?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      (target.previousElementSibling as HTMLElement | null)?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      (bodyRef.current?.firstElementChild as HTMLElement | null)?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      (bodyRef.current?.lastElementChild as HTMLElement | null)?.focus();
    } else if (event.key === "Enter" && onRowClick) {
      event.preventDefault();
      onRowClick(row);
    } else if (event.key === " " && selectable) {
      event.preventDefault();
      toggleOne(rowKey(row));
    }
  };

  const runExport = async (fn?: () => void | Promise<unknown>) => {
    if (!fn) return;
    setExporting(true);
    try {
      await fn();
    } finally {
      setExporting(false);
    }
  };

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
          {isFetching && !isLoading && (
            <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-label="Refreshing" />
          )}
          {onToggleColumn && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 gap-1.5">
                  <Columns3 className="size-3.5" /> Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {allColumns.map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.id}
                    checked={!hiddenColumns.includes(col.id)}
                    onCheckedChange={() => onToggleColumn(col.id)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {col.header}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {(onExportCsv || onExportXlsx) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 gap-1.5" disabled={exporting}>
                  {exporting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onExportCsv && (
                  <DropdownMenuItem onSelect={() => void runExport(onExportCsv)}>
                    Download CSV
                  </DropdownMenuItem>
                )}
                {onExportXlsx && (
                  <DropdownMenuItem onSelect={() => void runExport(onExportXlsx)}>
                    Queue Excel export
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {filterBar && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">{filterBar}</div>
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
            {caption && <caption className="sr-only">{caption}</caption>}
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {selectable && (
                  <TableHead className="w-9">
                    <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                  </TableHead>
                )}
                {visibleCols.map((col) => {
                  const active = sortBy === col.sortKey;
                  const Icon = !active ? ChevronsUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
                  return (
                    <TableHead
                      key={col.id}
                      style={
                        columnWidths[col.id]
                          ? { width: columnWidths[col.id] }
                          : col.width
                            ? { width: col.width }
                            : undefined
                      }
                      aria-sort={active ? (sortDir === "desc" ? "descending" : "ascending") : undefined}
                      className={cn(
                        "relative whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.1em]",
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
                      {resizable && onColumnResize && (
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Resize ${col.header} column`}
                          onPointerDown={(e) => startResize(col.id, e)}
                          className="absolute right-0 top-0 h-full w-1 cursor-col-resize select-none opacity-0 transition-opacity hover:bg-primary/50 hover:opacity-100"
                        />
                      )}
                    </TableHead>
                  );
                })}
                {rowActions && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody ref={bodyRef}>
              {rows.map((row) => {
                const id = rowKey(row);
                return (
                  <TableRow
                    key={id}
                    data-state={selected.includes(id) ? "selected" : undefined}
                    tabIndex={0}
                    onKeyDown={(e) => onRowKeyDown(e, row)}
                    className={cn(
                      "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      onRowClick && "cursor-pointer",
                    )}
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
                    {visibleCols.map((col) => (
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
          <div className="flex items-center gap-3">
            <p className="font-mono text-xs text-muted-foreground">
              {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
            </p>
            {onPageSizeChange && (
              <Select
                value={String(pageSize)}
                onValueChange={(v) => onPageSizeChange(Number(v))}
              >
                <SelectTrigger className="h-7 w-[92px] text-xs" aria-label="Rows per page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size} / page
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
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
