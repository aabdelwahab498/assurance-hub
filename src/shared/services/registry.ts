/**
 * Service registry — the single seam between UI and backend.
 *
 * Feature modules resolve services through `getService("notificationService")`.
 * Today an in-memory adapter is registered at bootstrap; when the ASP.NET Core
 * API ships, register an HTTP adapter instead — no UI change required.
 */
import type { SharedServiceMap } from "./contracts";

type Registry = Partial<SharedServiceMap>;

const registry: Registry = {};

export function registerService<K extends keyof SharedServiceMap>(
  key: K,
  implementation: SharedServiceMap[K],
) {
  registry[key] = implementation;
}

export function registerServices(services: Registry) {
  Object.assign(registry, services);
}

export function getService<K extends keyof SharedServiceMap>(key: K): SharedServiceMap[K] {
  const service = registry[key];
  if (!service) {
    throw new Error(
      `[services] "${String(key)}" is not registered. Register an adapter during bootstrap.`,
    );
  }
  return service as SharedServiceMap[K];
}

export function isServiceRegistered(key: keyof SharedServiceMap) {
  return Boolean(registry[key]);
}
