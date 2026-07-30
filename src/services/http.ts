/**
 * Transport layer placeholder.
 *
 * Every service goes through `request()`. Today it resolves against the local
 * in-memory dataset adapter; when the ASP.NET Core backend lands, swap the body
 * of `request()` for a `fetch(`${API_BASE}${path}`)` call — no UI change needed.
 */
import type { ApiError } from "./types";

export const API_BASE = "/api";

export class ServiceError extends Error {
  code: string;
  details?: Record<string, unknown>;
  constructor(error: ApiError) {
    super(error.message);
    this.code = error.code;
    this.details = error.details;
  }
}

const LATENCY_MS = 420;

/** Simulated transport. Replace with fetch() against the real API. */
export async function request<T>(
  _path: string,
  resolver: () => T | Promise<T>,
  options?: { latency?: number },
): Promise<T> {
  await new Promise((r) => setTimeout(r, options?.latency ?? LATENCY_MS));
  return resolver();
}

export function paginate<T>(items: T[], page = 1, pageSize = 10) {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
  };
}
