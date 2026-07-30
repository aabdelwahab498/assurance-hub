/**
 * Shared platform foundation (Volume 2.5).
 *
 * Import surface for every feature module:
 *   import { MetricCard, useQueryParams, formatBytes, Severity } from "@/shared";
 *
 * Layer boundaries:
 *   types/enums  → contracts, no runtime dependencies
 *   services     → interfaces + registry, no implementations
 *   utils        → pure functions
 *   hooks        → stateful, UI-agnostic
 *   components   → presentational, token-driven
 *   layouts      → page composition
 */
export * from "./enums";
export * from "./types";
export * from "./constants";
export * from "./tokens";
export * from "./icons";
export * from "./utils";
export * from "./services";
export * from "./hooks";
export * from "./components";
export * from "./layouts";
export * from "./contexts";
export { SharedProviders } from "./providers";
