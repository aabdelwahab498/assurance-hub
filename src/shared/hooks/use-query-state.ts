import { useCallback, useEffect, useMemo, useState } from "react";
import { PAGINATION } from "@/shared/constants";
import type { FilterValue, QueryParams } from "@/shared/types";
import type { SortDirection } from "@/shared/enums";

/** Debounced search term with the raw input value exposed for the field. */
export function useSearch(initial = "", delay = 250) {
  const [term, setTerm] = useState(initial);
  const [debounced, setDebounced] = useState(initial);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term), delay);
    return () => clearTimeout(id);
  }, [term, delay]);

  return { term, debouncedTerm: debounced, setTerm, clear: () => setTerm("") } as const;
}

/** Filter state keyed by filter id; "all" is the canonical "no filter" value. */
export function useFilters<T extends Record<string, FilterValue>>(initial: T) {
  const [filters, setFilters] = useState<T>(initial);

  const setFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const reset = useCallback(() => setFilters(initial), [initial]);

  const activeCount = useMemo(
    () =>
      Object.values(filters).filter(
        (v) => v !== undefined && v !== "" && v !== "all" && !(Array.isArray(v) && v.length === 0),
      ).length,
    [filters],
  );

  return { filters, setFilter, setFilters, reset, activeCount } as const;
}

export function usePagination(pageSize: number = PAGINATION.defaultPageSize) {
  const [page, setPage] = useState<number>(PAGINATION.defaultPage);
  const [size, setSize] = useState(pageSize);

  const setPageSize = useCallback((next: number) => {
    setSize(next);
    setPage(1);
  }, []);

  const pageCount = useCallback((total: number) => Math.max(1, Math.ceil(total / size)), [size]);

  return {
    page,
    pageSize: size,
    setPage,
    setPageSize,
    reset: () => setPage(1),
    pageCount,
  } as const;
}

export function useSorting(defaultField: string, defaultDirection: SortDirection = "asc") {
  const [sortBy, setSortBy] = useState(defaultField);
  const [sortDir, setSortDir] = useState<SortDirection>(defaultDirection);

  const toggle = useCallback(
    (field: string) => {
      if (field === sortBy) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      else {
        setSortBy(field);
        setSortDir("asc");
      }
    },
    [sortBy],
  );

  return { sortBy, sortDir, setSortBy, setSortDir, toggle } as const;
}

export function useSelection<T extends string = string>(initial: T[] = []) {
  const [selected, setSelected] = useState<T[]>(initial);

  const toggle = useCallback((id: T) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }, []);

  const toggleAll = useCallback((ids: T[]) => {
    setSelected((prev) => (prev.length === ids.length ? [] : ids));
  }, []);

  return {
    selected,
    setSelected,
    toggle,
    toggleAll,
    clear: () => setSelected([]),
    isSelected: (id: T) => selected.includes(id),
    count: selected.length,
  } as const;
}

/**
 * Composes search + filters + sorting + pagination into the QueryParams object
 * every service contract accepts.
 */
export function useQueryParams<T extends Record<string, FilterValue>>(options: {
  initialFilters: T;
  defaultSortBy: string;
  defaultSortDir?: SortDirection;
  pageSize?: number;
}) {
  const search = useSearch();
  const filters = useFilters(options.initialFilters);
  const sorting = useSorting(options.defaultSortBy, options.defaultSortDir);
  const pagination = usePagination(options.pageSize);

  useEffect(() => {
    pagination.setPage(1);
  }, [search.debouncedTerm, filters.filters, sorting.sortBy, sorting.sortDir]); // eslint-disable-line react-hooks/exhaustive-deps

  const params: QueryParams = useMemo(
    () => ({
      search: search.debouncedTerm || undefined,
      page: pagination.page,
      pageSize: pagination.pageSize,
      sortBy: sorting.sortBy,
      sortDir: sorting.sortDir,
      filters: filters.filters,
    }),
    [
      search.debouncedTerm,
      pagination.page,
      pagination.pageSize,
      sorting.sortBy,
      sorting.sortDir,
      filters.filters,
    ],
  );

  return { params, search, filters, sorting, pagination } as const;
}
