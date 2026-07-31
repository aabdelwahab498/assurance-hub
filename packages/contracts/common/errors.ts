/**
 * Standardised error shapes shared across every service interface in this
 * package. Framework-free.
 */

export const ErrorCode = {
  ValidationFailed: "validation_failed",
  NotFound: "not_found",
  Unauthorized: "unauthorized",
  Forbidden: "forbidden",
  Conflict: "conflict",
  RateLimited: "rate_limited",
  InternalError: "internal_error",
  DependencyFailure: "dependency_failure",
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ApiError {
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

/** RFC 7807 "Problem Details" shape, for HTTP-transport error payloads. */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: ErrorCode;
  errors?: Record<string, string[]>;
  traceId?: string;
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
