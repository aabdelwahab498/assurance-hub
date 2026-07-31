/** Platform Settings — commands. */
import type { Command, ID } from "../common";
import type { NotificationChannel, PlanTier, SubscriptionPlan } from "./enums";
import type { OrganizationProfile, PreferencesSettings, SecuritySettings } from "./models";
import type { ApiKeyDraft } from "./dtos";

export type UpdateOrganizationCommand = Command<"settings.organization.update", { patch: Partial<OrganizationProfile> }>;
export type UpdatePreferencesCommand = Command<"settings.preferences.update", { patch: Partial<PreferencesSettings> }>;
export type ToggleNotificationChannelCommand = Command<"settings.notifications.toggle", { event: string; channel: NotificationChannel; enabled: boolean }>;
export type ConnectIntegrationCommand = Command<"settings.integrations.connect", { id: ID }>;
export type DisconnectIntegrationCommand = Command<"settings.integrations.disconnect", { id: ID }>;
export type CreateApiKeyCommand = Command<"settings.apiKeys.create", { draft: ApiKeyDraft }>;
export type RotateApiKeyCommand = Command<"settings.apiKeys.rotate", { id: ID }>;
export type RevokeApiKeyCommand = Command<"settings.apiKeys.revoke", { id: ID }>;
export type UpdateSecuritySettingsCommand = Command<"settings.security.update", { patch: Partial<SecuritySettings> }>;
export type ChangeSubscriptionTierCommand = Command<"settings.subscription.changeTier", { tier: PlanTier }>;
export type ChangeBillingCycleCommand = Command<"settings.subscription.changeBillingCycle", { cycle: "monthly" | "annual" }>;
export type UpdateUsageQuotaLimitCommand = Command<"settings.usageQuota.updateLimit", { id: ID; limit: number }>;
export type ToggleFeatureFlagCommand = Command<"settings.featureFlags.toggle", { id: ID; enabled: boolean }>;
export type SetFeatureFlagRolloutCommand = Command<"settings.featureFlags.setRollout", { id: ID; percent: number }>;
export type SuspendTenantCommand = Command<"settings.tenants.suspend", { id: ID }>;
export type ActivateTenantCommand = Command<"settings.tenants.activate", { id: ID }>;
export type CreateBackupCommand = Command<"settings.backups.create", { label: string }>;
export type RestoreBackupCommand = Command<"settings.backups.restore", { id: ID }>;
export type ApproveSettingRequestCommand = Command<"settings.approvals.approve", { id: ID; reason?: string }>;
export type RejectSettingRequestCommand = Command<"settings.approvals.reject", { id: ID; reason: string }>;

export type SettingsCommand =
  | UpdateOrganizationCommand | UpdatePreferencesCommand | ToggleNotificationChannelCommand
  | ConnectIntegrationCommand | DisconnectIntegrationCommand | CreateApiKeyCommand | RotateApiKeyCommand
  | RevokeApiKeyCommand | UpdateSecuritySettingsCommand | ChangeSubscriptionTierCommand
  | ChangeBillingCycleCommand | UpdateUsageQuotaLimitCommand | ToggleFeatureFlagCommand
  | SetFeatureFlagRolloutCommand | SuspendTenantCommand | ActivateTenantCommand
  | CreateBackupCommand | RestoreBackupCommand | ApproveSettingRequestCommand | RejectSettingRequestCommand;
