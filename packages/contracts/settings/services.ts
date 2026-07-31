/** Platform Settings — service interfaces. Documentation only; no implementations. */
import type { AuditLog, ID, Integration, Paginated, QueryParams } from "../common";
import type { NotificationChannel, PlanTier } from "./enums";
import type { ApiKeyDraft, ApiKeyIssuedDto } from "./dtos";
import type {
  ApiKey, ApprovalRequest, BackupRecord, FeatureFlagSetting, NotificationMatrixEntry, OrganizationProfile,
  PreferencesSettings, SecuritySettings, SubscriptionPlan, Tenant, UsageQuota,
} from "./models";

export interface OrganizationService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/organization` */
  get(): Promise<OrganizationProfile>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/settings/organization` */
  update(patch: Partial<OrganizationProfile>): Promise<OrganizationProfile>;
}

export interface PreferencesService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/settings/preferences` */
  get(): Promise<PreferencesSettings>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/settings/preferences` */
  update(patch: Partial<PreferencesSettings>): Promise<PreferencesSettings>;
}

export interface NotificationSettingsService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/notifications/matrix` */
  matrix(): Promise<NotificationMatrixEntry[]>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/settings/notifications/matrix` */
  toggle(event: string, channel: NotificationChannel, enabled: boolean): Promise<NotificationMatrixEntry>;
}

export interface IntegrationSettingsService {
  /** Requires `Permission.IntegrationManage`. `GET /api/v1/settings/integrations` */
  list(): Promise<Integration[]>;
  /** Requires `Permission.IntegrationManage`. `POST /api/v1/settings/integrations/{id}/connect` */
  connect(id: ID): Promise<Integration>;
  /** Requires `Permission.IntegrationManage`. `POST /api/v1/settings/integrations/{id}/disconnect` */
  disconnect(id: ID): Promise<Integration>;
}

export interface ApiKeyService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/api-keys` */
  list(): Promise<ApiKey[]>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/api-keys` */
  create(draft: ApiKeyDraft): Promise<ApiKeyIssuedDto>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/api-keys/{id}/rotate` */
  rotate(id: ID): Promise<ApiKeyIssuedDto>;
  /** Requires `Permission.SettingsManage`. `DELETE /api/v1/settings/api-keys/{id}` */
  revoke(id: ID): Promise<void>;
}

export interface AuditLogService {
  /** Requires `Permission.AuditRead`. `GET /api/v1/settings/audit-logs` */
  list(params?: QueryParams): Promise<Paginated<AuditLog>>;
}

export interface SecuritySettingsService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/security` */
  get(): Promise<SecuritySettings>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/settings/security` */
  update(patch: Partial<SecuritySettings>): Promise<SecuritySettings>;
}

export interface SubscriptionService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/subscription` */
  get(): Promise<SubscriptionPlan>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/subscription/tier` */
  changeTier(tier: PlanTier): Promise<SubscriptionPlan>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/subscription/billing-cycle` */
  changeBillingCycle(cycle: SubscriptionPlan["billingCycle"]): Promise<SubscriptionPlan>;
}

export interface UsageQuotaService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/usage-quotas` */
  list(): Promise<UsageQuota[]>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/settings/usage-quotas/{id}` */
  updateLimit(id: ID, limit: number): Promise<UsageQuota>;
}

export interface FeatureFlagService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/feature-flags` */
  list(): Promise<FeatureFlagSetting[]>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/settings/feature-flags/{id}` */
  toggle(id: ID, enabled: boolean): Promise<FeatureFlagSetting>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/settings/feature-flags/{id}/rollout` */
  setRollout(id: ID, percent: number): Promise<FeatureFlagSetting>;
}

export interface TenantService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/tenants` */
  list(params?: QueryParams): Promise<Paginated<Tenant>>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/tenants/{id}/suspend` */
  suspend(id: ID): Promise<Tenant>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/tenants/{id}/activate` */
  activate(id: ID): Promise<Tenant>;
}

export interface BackupService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/backups` */
  list(): Promise<BackupRecord[]>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/backups` */
  create(label: string): Promise<BackupRecord>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/backups/{id}/restore` */
  restore(id: ID): Promise<void>;
}

export interface SettingApprovalService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/settings/approvals` */
  list(params?: QueryParams): Promise<Paginated<ApprovalRequest>>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/approvals/{id}/approve` */
  approve(id: ID, reason?: string): Promise<ApprovalRequest>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/settings/approvals/{id}/reject` */
  reject(id: ID, reason: string): Promise<ApprovalRequest>;
}
