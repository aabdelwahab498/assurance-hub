/**
 * Transport-level primitives shared by every service contract.
 * Backend-agnostic: an ASP.NET Core API can satisfy these verbatim.
 */
import type { SortDirection } from "@/shared/enums";

export type ID = string;
export type ISODateString = string;

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export type FilterValue = string | string[] | number | boolean | undefined;

export interface QueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDir?: SortDirection;
  filters?: Record<string, FilterValue>;
}

export interface SortDescriptor {
  field: string;
  direction: SortDirection;
}

export type FilterOperator =
  | "eq"
  | "neq"
  | "contains"
  | "startsWith"
  | "in"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between";

export interface FilterDescriptor {
  field: string;
  operator: FilterOperator;
  value: FilterValue;
}

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

export interface FilterDefinition {
  id: string;
  label: string;
  type: "select" | "multi-select" | "text" | "date-range" | "number-range" | "boolean";
  options?: FilterOption[];
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface Result<T> {
  data?: T;
  error?: ApiError;
}

export interface AuditableEntity {
  id: ID;
  createdAt: ISODateString;
  createdBy?: string;
  updatedAt: ISODateString;
  updatedBy?: string;
}

export type TrendDirection = "up" | "down" | "flat";

export interface TimeSeriesPoint {
  date: ISODateString;
  [series: string]: number | string;
}

export interface KeyValue<T = string> {
  key: string;
  value: T;
}
