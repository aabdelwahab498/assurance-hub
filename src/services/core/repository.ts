/**
 * Generic in-memory repository — the single mock backend engine.
 *
 * Every module-level service resolves through a repository instead of touching
 * a dataset module directly. The public surface (`list`, `get`, `create`,
 * `update`, `remove`, `export`) mirrors the ASP.NET Core resource convention,
 * so an HTTP repository can be swapped in with no feature-module change.
 *
 * Features: filtering, quick + advanced search, sorting, pagination,
 * latency simulation, deterministic failure injection and retry with backoff.
 */
import type { ID, Paginated, QueryParams } from "@/shared/types";
import { ServiceError } from "../http";

export interface RepositoryOptions<T> {
  /** Resource name — used for error codes and telemetry. */
  resource: string;
  /** Stable identity accessor. */
  identify: (entity: T) => ID;
  /** Fields concatenated for quick search. */
  searchKeys?: (keyof T)[];
  /** Fields matched exactly (single value or `in` list) from `params.filters`. */
  filterKeys?: (keyof T)[];
  /** Simulated round-trip latency window. */
  latency?: [number, number];
  /** 0–1 probability of a simulated transport failure. */
  failureRate?: number;
  /** Attempts (including the first) before the error surfaces. */
  retries?: number;
  defaultPageSize?: number;
}

export function textOf(value: unknown): string {
  if (value == null) return "";
  if (Array.isArray(value)) return value.join(" ");
  if (typeof value === "object") return Object.values(value as object).map(textOf).join(" ");
  return String(value);
}

function compare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return textOf(a).localeCompare(textOf(b), undefined, { numeric: true });
}

/** Deterministic PRNG so simulated failures are reproducible per resource. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function applyQuery<T extends object>(
  items: readonly T[],
  params: QueryParams = {},
  searchKeys: (keyof T)[] = [],
  filterKeys: (keyof T)[] = [],
): T[] {
  let out = [...items];

  const term = params.search?.trim().toLowerCase();
  if (term) {
    const keys = searchKeys.length ? searchKeys : (Object.keys(out[0] ?? {}) as (keyof T)[]);
    out = out.filter((item) =>
      keys
        .map((k) => textOf(item[k]))
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }

  for (const key of filterKeys) {
    const raw = params.filters?.[key as string];
    if (raw === undefined || raw === null || raw === "" || raw === "all") continue;
    const allowed = (Array.isArray(raw) ? raw : [raw]).map(String);
    if (!allowed.length) continue;
    out = out.filter((item) => {
      const value = item[key];
      if (Array.isArray(value)) return value.some((v) => allowed.includes(String(v)));
      return allowed.includes(textOf(value));
    });
  }

  if (params.sortBy) {
    const dir = params.sortDir === "desc" ? -1 : 1;
    const key = params.sortBy as keyof T;
    out.sort((a, b) => compare(a[key], b[key]) * dir);
  }

  return out;
}

export function paginateItems<T>(items: T[], params: QueryParams = {}, fallback = 25): Paginated<T> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, params.pageSize ?? fallback);
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page, pageSize, total: items.length };
}

export function toCsvBlob(rows: Record<string, unknown>[]): Blob {
  if (!rows.length) return new Blob([""], { type: "text/csv;charset=utf-8" });
  const header = Object.keys(rows[0]);
  const escape = (v: unknown) => `"${textOf(v).replace(/"/g, '""')}"`;
  const body = rows.map((row) => header.map((h) => escape(row[h])).join(",")).join("\n");
  return new Blob([`${header.join(",")}\n${body}`], { type: "text/csv;charset=utf-8" });
}

export interface Repository<T extends object> {
  readonly resource: string;
  all(): Promise<T[]>;
  query(params?: QueryParams): Promise<T[]>;
  list(params?: QueryParams): Promise<Paginated<T>>;
  get(id: ID): Promise<T>;
  find(predicate: (entity: T) => boolean): Promise<T | undefined>;
  create(entity: T): Promise<T>;
  update(id: ID, patch: Partial<T>): Promise<T>;
  remove(ids: ID[]): Promise<void>;
  exportCsv(params?: QueryParams, project?: (entity: T) => Record<string, unknown>): Promise<Blob>;
  /** Synchronous read for derived aggregates inside a service. */
  snapshot(): T[];
  reset(seed?: T[]): void;
  subscribe(listener: (items: T[]) => void): () => void;
}

const globalDelayScale = 1;

export function createRepository<T extends object>(
  seed: readonly T[],
  options: RepositoryOptions<T>,
): Repository<T> {
  const {
    resource,
    identify,
    searchKeys = [],
    filterKeys = [],
    latency = [180, 460],
    failureRate = 0,
    retries = 2,
    defaultPageSize = 25,
  } = options;

  let items: T[] = [...seed];
  const listeners = new Set<(items: T[]) => void>();
  const random = seeded(resource);

  const emit = () => listeners.forEach((l) => l([...items]));

  const wait = () =>
    new Promise<void>((r) =>
      setTimeout(r, (latency[0] + random() * (latency[1] - latency[0])) * globalDelayScale),
    );

  /** Simulated transport with retry + exponential backoff. */
  async function transport<R>(operation: string, resolver: () => R): Promise<R> {
    let attempt = 0;
    for (;;) {
      attempt += 1;
      await wait();
      const fails = failureRate > 0 && random() < failureRate;
      if (!fails) return resolver();
      if (attempt >= Math.max(1, retries)) {
        throw new ServiceError({
          code: `${resource}.${operation}_failed`,
          message: `Unable to ${operation} ${resource}. The service did not respond.`,
          details: { attempts: attempt },
        });
      }
      await new Promise((r) => setTimeout(r, 120 * 2 ** attempt));
    }
  }

  return {
    resource,
    snapshot: () => [...items],
    reset(next) {
      items = [...(next ?? seed)];
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    all: () => transport("load", () => [...items]),
    query: (params) => transport("query", () => applyQuery(items, params, searchKeys, filterKeys)),
    list: (params) =>
      transport("list", () =>
        paginateItems(applyQuery(items, params, searchKeys, filterKeys), params, defaultPageSize),
      ),
    get: (id) =>
      transport("get", () => {
        const found = items.find((item) => identify(item) === id);
        if (!found) {
          throw new ServiceError({
            code: `${resource}.not_found`,
            message: `${resource} "${id}" was not found.`,
          });
        }
        return found;
      }),
    find: (predicate) => transport("find", () => items.find(predicate)),
    create: (entity) =>
      transport("create", () => {
        items = [entity, ...items];
        emit();
        return entity;
      }),
    update: (id, patch) =>
      transport("update", () => {
        let updated: T | undefined;
        items = items.map((item) => {
          if (identify(item) !== id) return item;
          updated = { ...item, ...patch };
          return updated;
        });
        if (!updated) {
          throw new ServiceError({
            code: `${resource}.not_found`,
            message: `${resource} "${id}" was not found.`,
          });
        }
        emit();
        return updated;
      }),
    remove: (ids) =>
      transport("delete", () => {
        const set = new Set(ids);
        items = items.filter((item) => !set.has(identify(item)));
        emit();
      }),
    exportCsv: (params, project) =>
      transport("export", () => {
        const rows = applyQuery(items, params, searchKeys, filterKeys).map(
          (item) => (project ? project(item) : (item as unknown as Record<string, unknown>)),
        );
        return toCsvBlob(rows);
      }),
  };
}
