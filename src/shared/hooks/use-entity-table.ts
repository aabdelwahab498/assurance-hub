import { useCallback, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { FilterValue, Paginated, QueryParams } from "@/shared/types";
import type { SortDirection } from "@/shared/enums";
import { useLocalStorage } from "./use-local-storage";

export interface SavedTableFilter {
  id: string;
  name: string;
  params: Pick<QueryParams, "search" | "filters" | "sortBy" | "sortDir">;
}

export interface EntityTableOptions<T> {
  /** Stable key: query cache namespace + saved-filter/column-preference storage. */
  key: string;
  fetcher: (params: QueryParams) => Promise<Paginated<T>>;
  identify: (row: T) => string;
  columns: string[];
  defaultPageSize?: number;
  defaultSort?: { field: string; direction: SortDirection };
  defaultFilters?: Record<string, FilterValue>;
  /** Poll interval in ms for auto refresh; 0 disables. */
  refreshInterval?: number;
}

/**
 * The single table state engine. Owns query params, selection, saved filters
 * and column visibility so no page re-implements table behaviour.
 */
export function useEntityTable<T>(options: EntityTableOptions<T>) {
  const {
    key,
    fetcher,
    identify,
    columns,
    defaultPageSize = 25,
    defaultSort,
    defaultFilters = {},
    refreshInterval = 0,
  } = options;

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, FilterValue>>(defaultFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortBy, setSortBy] = useState(defaultSort?.field);
  const [sortDir, setSortDir] = useState<SortDirection>(defaultSort?.direction ?? "asc");
  const [selected, setSelected] = useState<string[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(refreshInterval > 0);

  const { value: hiddenColumns, setValue: setHiddenColumns } = useLocalStorage<string[]>(
    `table.${key}.hidden`,
    [],
  );
  const { value: columnWidths, setValue: setColumnWidths } = useLocalStorage<Record<string, number>>(
    `table.${key}.widths`,
    {},
  );
  const { value: savedFilters, setValue: setSavedFilters } = useLocalStorage<SavedTableFilter[]>(
    `table.${key}.filters`,
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters, pageSize, sortBy, sortDir]);

  const params = useMemo<QueryParams>(
    () => ({ page, pageSize, search: debouncedSearch || undefined, sortBy, sortDir, filters }),
    [page, pageSize, debouncedSearch, sortBy, sortDir, filters],
  );

  const query = useQuery({
    queryKey: [key, params],
    queryFn: () => fetcher(params),
    placeholderData: keepPreviousData,
    refetchInterval: autoRefresh && refreshInterval > 0 ? refreshInterval : false,
  });

  const rows = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const toggleSort = useCallback(
    (field: string) => {
      setSortBy((current) => {
        if (current === field) {
          setSortDir((d) => (d === "asc" ? "desc" : "asc"));
          return current;
        }
        setSortDir("asc");
        return field;
      });
    },
    [],
  );

  const setFilter = useCallback((field: string, value: FilterValue) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
    setSearch("");
  }, [defaultFilters]);

  const toggleRow = useCallback((id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const togglePageSelection = useCallback(() => {
    const ids = rows.map(identify);
    setSelected((prev) => (ids.every((id) => prev.includes(id)) ? [] : ids));
  }, [rows, identify]);

  const toggleColumn = useCallback(
    (column: string) => {
      setHiddenColumns(
        hiddenColumns.includes(column)
          ? hiddenColumns.filter((c) => c !== column)
          : [...hiddenColumns, column],
      );
    },
    [hiddenColumns, setHiddenColumns],
  );

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns.includes(c)),
    [columns, hiddenColumns],
  );

  const saveCurrentFilter = useCallback(
    (name: string) => {
      setSavedFilters([
        ...savedFilters,
        { id: `sf-${Date.now().toString(36)}`, name, params: { search: debouncedSearch, filters, sortBy, sortDir } },
      ]);
    },
    [savedFilters, setSavedFilters, debouncedSearch, filters, sortBy, sortDir],
  );

  const applySavedFilter = useCallback((filter: SavedTableFilter) => {
    setSearch(filter.params.search ?? "");
    setFilters(filter.params.filters ?? {});
    setSortBy(filter.params.sortBy);
    setSortDir(filter.params.sortDir ?? "asc");
  }, []);

  const removeSavedFilter = useCallback(
    (id: string) => setSavedFilters(savedFilters.filter((f) => f.id !== id)),
    [savedFilters, setSavedFilters],
  );

  return {
    // data
    rows,
    total,
    query,
    params,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refresh: query.refetch,
    // search + filters
    search,
    setSearch,
    filters,
    setFilter,
    setFilters,
    resetFilters,
    activeFilterCount: Object.values(filters).filter(
      (v) => v !== undefined && v !== "" && v !== "all" && !(Array.isArray(v) && !v.length),
    ).length,
    // sorting
    sortBy,
    sortDir,
    toggleSort,
    // pagination
    page,
    pageSize,
    pageCount,
    setPage,
    setPageSize,
    // selection
    selected,
    setSelected,
    toggleRow,
    togglePageSelection,
    clearSelection: () => setSelected([]),
    // columns
    columns,
    visibleColumns,
    hiddenColumns,
    toggleColumn,
    columnWidths,
    setColumnWidth: (column: string, width: number) =>
      setColumnWidths({ ...columnWidths, [column]: width }),
    // saved views
    savedFilters,
    saveCurrentFilter,
    applySavedFilter,
    removeSavedFilter,
    // auto refresh
    autoRefresh,
    setAutoRefresh,
  } as const;
}
