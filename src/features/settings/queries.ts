/**
 * TanStack Query options for the Settings module (platform settings + control plane).
 * Every option resolves a typed service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { QueryParams } from "@/shared/types";
import {
  apiKeyService,
  auditLogService,
  backupService,
  featureFlagService,
  integrationSettingsService,
  notificationSettingsService,
  organizationService,
  preferencesService,
  securitySettingsService,
  settingApprovalService,
  subscriptionService,
  tenantService,
  usageQuotaService,
} from "@/services/platform-settings";

const key = (...parts: unknown[]) => ["settings", ...parts];

export const organizationQuery = () =>
  queryOptions({ queryKey: key("organization"), queryFn: () => organizationService.get() });

export const preferencesQuery = () =>
  queryOptions({ queryKey: key("preferences"), queryFn: () => preferencesService.get() });

export const notificationMatrixQuery = () =>
  queryOptions({ queryKey: key("notifications"), queryFn: () => notificationSettingsService.matrix() });

export const integrationsQuery = () =>
  queryOptions({ queryKey: key("integrations"), queryFn: () => integrationSettingsService.list() });

export const apiKeysQuery = () =>
  queryOptions({ queryKey: key("api-keys"), queryFn: () => apiKeyService.list() });

export const auditLogQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("audit-log", params), queryFn: () => auditLogService.list(params) });

export const securitySettingsQuery = () =>
  queryOptions({ queryKey: key("security"), queryFn: () => securitySettingsService.get() });

export const subscriptionQuery = () =>
  queryOptions({ queryKey: key("subscription"), queryFn: () => subscriptionService.get() });

export const usageQuotasQuery = () =>
  queryOptions({ queryKey: key("quotas"), queryFn: () => usageQuotaService.list() });

export const featureFlagsQuery = () =>
  queryOptions({ queryKey: key("feature-flags"), queryFn: () => featureFlagService.list() });

export const tenantsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("tenants", params), queryFn: () => tenantService.list(params) });

export const backupsQuery = () =>
  queryOptions({
    queryKey: key("backups"),
    queryFn: () => backupService.list(),
    refetchInterval: (query) => (query.state.data?.some((b) => b.status === "queued" || b.status === "running") ? 1500 : false),
  });

export const approvalsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("approvals", params), queryFn: () => settingApprovalService.list(params) });
