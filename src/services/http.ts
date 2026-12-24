/**
 * Transport layer seam with Feature-Flagged HTTP cutover.
 *
 * - Default (Lovable preview / no backend): `isHttpAdapterEnabled()` returns `false`
 *   and every service resolves cleanly through the local deterministic dataset.
 * - Backend mode (`VITE_USE_HTTP_VULNREVEALER=true` or `VITE_USE_HTTP_ADAPTERS=true`):
 *   services call the ASP.NET Core `/api/v1` endpoints via `httpFetch()` / `httpFetchBlob()`.
 *
 * Edge/SSR safe: uses only Web standard `fetch` and `import.meta.env`.
 */
import type { ApiError } from "./types";

function readEnv(key: string): string | undefined {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  if (metaEnv && typeof metaEnv[key] === "string") {
    return metaEnv[key];
  }
  const proc = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[key];
}

export const API_BASE = readEnv("VITE_API_BASE") || "/api/v1";

export function isHttpAdapterEnabled(moduleKey?: string): boolean {
  if (readEnv("VITE_USE_HTTP_ADAPTERS") === "true") return true;
  if (readEnv("VITE_USE_HTTP_VULNREVEALER") === "true") return true;
  if (moduleKey && readEnv(`VITE_USE_HTTP_${moduleKey.toUpperCase()}`) === "true") return true;
  return false;
}

export class ServiceError extends Error {
  code: string;
  status?: number;
  details?: Record<string, unknown>;
  constructor(error: ApiError & { status?: number }) {
    super(error.message);
    this.code = error.code;
    this.status = error.status;
    this.details = error.details;
  }
}

const LATENCY_MS = 420;

/** Simulated local transport used when Feature Flag is off (Lovable preview mode). */
export async function request<T>(
  _path: string,
  resolver: () => T | Promise<T>,
  options?: { latency?: number },
): Promise<T> {
  await new Promise((r) => setTimeout(r, options?.latency ?? LATENCY_MS));
  return resolver();
}

function buildUrl(path: string): string {
  const base = (readEnv("VITE_API_BASE") || API_BASE).replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

async function parseErrorResponse(response: Response): Promise<ServiceError> {
  let code = `http_${response.status}`;
  let message = response.statusText || "Request failed";
  let details: Record<string, unknown> | undefined;

  try {
    const body = (await response.json()) as Record<string, unknown>;
    if (typeof body.detail === "string" && body.detail) message = body.detail;
    else if (typeof body.title === "string" && body.title) message = body.title;
    else if (typeof body.message === "string" && body.message) message = body.message;
    if (typeof body.type === "string" && body.type) code = body.type;
    if (body.errors && typeof body.errors === "object") {
      details = body.errors as Record<string, unknown>;
    }
  } catch {
    // Non-JSON error body; retain status text.
  }

  return new ServiceError({ code, message, status: response.status, details });
}

/** Real HTTP JSON transport against the ASP.NET Core /api/v1 endpoints. */
export async function httpFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(buildUrl(path), { ...init, headers });
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

/** Real HTTP binary/text download transport (HTML RTL, Markdown, SARIF, CSV, JSON). */
export async function httpFetchBlob(path: string, init?: RequestInit): Promise<Blob> {
  const response = await fetch(buildUrl(path), init);
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return await response.blob();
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
