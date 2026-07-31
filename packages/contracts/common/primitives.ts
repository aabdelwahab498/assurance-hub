/**
 * Transport-level primitives shared by every domain contract in this package.
 * Framework-free, backend-agnostic (an ASP.NET Core API can satisfy these verbatim).
 * Mirrors src/shared/types/core.ts.
 */
import type { IntegrationCategory, SortDirection } from "./enums";

export type ID = string;
export type ISODateString = string;

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface PageRequest {
  page?: number;
  pageSize?: number;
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

/** Generic metric-card shape shared by dashboard summaries across modules. */
export interface MetricCardModel {
  id: string;
  label: string;
  value: number;
  unit?: "count" | "percent" | "score" | "ms" | "seconds";
  delta?: number;
  trend?: TrendDirection;
  intent?: "default" | "success" | "warning" | "danger";
}

/** Immutable audit-trail record emitted for every privileged platform action. */
export interface AuditLog {
  id: ID;
  actorId: ID;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: ID;
  ipAddress?: string;
  userAgent?: string;
  outcome: "success" | "failure";
  metadata?: Record<string, unknown>;
  createdAt: ISODateString;
}

/** Third-party system connected to the workspace (SCM, CI, tracker, messaging…). */
export interface Integration extends AuditableEntity {
  name: string;
  provider: string;
  category: IntegrationCategory;
  connected: boolean;
  accountLabel?: string;
  scopes: string[];
  lastSyncAt?: ISODateString;
  health: "healthy" | "degraded" | "error";
}
