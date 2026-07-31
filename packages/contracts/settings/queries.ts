/** Platform Settings — queries. */
import type { Query, QueryParams } from "../common";

export type GetOrganizationQuery = Query<"settings.organization.get", Record<string, never>>;
export type GetPreferencesQuery = Query<"settings.preferences.get", Record<string, never>>;
export type GetNotificationMatrixQuery = Query<"settings.notifications.matrix", Record<string, never>>;
export type ListIntegrationsQuery = Query<"settings.integrations.list", Record<string, never>>;
export type ListApiKeysQuery = Query<"settings.apiKeys.list", Record<string, never>>;
export type ListAuditLogsQuery = Query<"settings.auditLogs.list", { params?: QueryParams }>;
export type GetSecuritySettingsQuery = Query<"settings.security.get", Record<string, never>>;
export type GetSubscriptionQuery = Query<"settings.subscription.get", Record<string, never>>;
export type ListUsageQuotasQuery = Query<"settings.usageQuota.list", Record<string, never>>;
export type ListFeatureFlagsQuery = Query<"settings.featureFlags.list", Record<string, never>>;
export type ListTenantsQuery = Query<"settings.tenants.list", { params?: QueryParams }>;
export type ListBackupsQuery = Query<"settings.backups.list", Record<string, never>>;
export type ListSettingApprovalsQuery = Query<"settings.approvals.list", { params?: QueryParams }>;

export type SettingsQuery =
  | GetOrganizationQuery | GetPreferencesQuery | GetNotificationMatrixQuery | ListIntegrationsQuery
  | ListApiKeysQuery | ListAuditLogsQuery | GetSecuritySettingsQuery | GetSubscriptionQuery
  | ListUsageQuotasQuery | ListFeatureFlagsQuery | ListTenantsQuery | ListBackupsQuery | ListSettingApprovalsQuery;
