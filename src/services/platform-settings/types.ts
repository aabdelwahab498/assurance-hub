/**
 * Platform Settings — domain models and service contracts.
 * INTERFACES ONLY. Shaped so an ASP.NET Core API can satisfy them verbatim.
 */
import type { IntegrationCategory, NotificationType, ThemeMode } from "@/shared/enums";
import type { AuditLog, ID, ISODateString, Integration, Paginated, QueryParams } from "@/shared/types";

export interface OrganizationProfile {
  name: string;
  slug: string;
  supportEmail: string;
  website: string;
  timezone: string;
  region: string;
  description: string;
}

export interface PreferencesSettings {
  theme: ThemeMode;
  density: "comfortable" | "compact";
  language: string;
  weekStartsOn: "sunday" | "monday";
}

export type NotificationChannel = "email" | "in-app" | "slack" | "webhook";

export interface NotificationMatrixEntry {
  event: string;
  label: string;
  channels: Record<NotificationChannel, boolean>;
}

export interface ApiKey {
  id: ID;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: ISODateString;
  lastUsedAt?: ISODateString;
  revoked: boolean;
}

export interface ApiKeyDraft {
  name: string;
  scopes: string[];
}

export interface OrganizationService {
  get(): Promise<OrganizationProfile>;
  update(patch: Partial<OrganizationProfile>): Promise<OrganizationProfile>;
}

export interface PreferencesService {
  get(): Promise<PreferencesSettings>;
  update(patch: Partial<PreferencesSettings>): Promise<PreferencesSettings>;
}

export interface NotificationSettingsService {
  matrix(): Promise<NotificationMatrixEntry[]>;
  toggle(event: string, channel: NotificationChannel, enabled: boolean): Promise<NotificationMatrixEntry>;
}

export interface IntegrationSettingsService {
  list(): Promise<Integration[]>;
  connect(id: ID): Promise<Integration>;
  disconnect(id: ID): Promise<Integration>;
}

export interface ApiKeyService {
  list(): Promise<ApiKey[]>;
  create(draft: ApiKeyDraft): Promise<{ key: ApiKey; secret: string }>;
  rotate(id: ID): Promise<{ key: ApiKey; secret: string }>;
  revoke(id: ID): Promise<void>;
}

export interface AuditLogService {
  list(params?: QueryParams): Promise<Paginated<AuditLog>>;
}

/* --------------------------------------------------------- security & access */

export interface SecuritySettings {
  ssoEnforced: boolean;
  mfaRequired: boolean;
  passwordMinLength: number;
  sessionTimeoutMinutes: number;
  ipAllowlist: string[];
  auditRetentionDays: number;
}

export interface SecuritySettingsService {
  get(): Promise<SecuritySettings>;
  update(patch: Partial<SecuritySettings>): Promise<SecuritySettings>;
}

/* --------------------------------------------------------- SaaS control plane */

export type PlanTier = "trial" | "team" | "business" | "enterprise";
export type SubscriptionStatus = "active" | "trialing" | "past_due" | "canceled";

export interface SubscriptionPlan {
  tier: PlanTier;
  status: SubscriptionStatus;
  seats: number;
  seatsUsed: number;
  pricePerSeat: number;
  billingCycle: "monthly" | "annual";
  renewsAt: ISODateString;
  trialEndsAt?: ISODateString;
}

export interface SubscriptionService {
  get(): Promise<SubscriptionPlan>;
  changeTier(tier: PlanTier): Promise<SubscriptionPlan>;
  changeBillingCycle(cycle: SubscriptionPlan["billingCycle"]): Promise<SubscriptionPlan>;
}

export interface UsageQuota {
  id: ID;
  metric: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
}

export interface UsageQuotaService {
  list(): Promise<UsageQuota[]>;
  updateLimit(id: ID, limit: number): Promise<UsageQuota>;
}

export type FeatureFlagAudience = "all" | "beta" | "internal";

export interface FeatureFlagSetting {
  id: ID;
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  rolloutPercent: number;
  audience: FeatureFlagAudience;
}

export interface FeatureFlagService {
  list(): Promise<FeatureFlagSetting[]>;
  toggle(id: ID, enabled: boolean): Promise<FeatureFlagSetting>;
  setRollout(id: ID, percent: number): Promise<FeatureFlagSetting>;
}

export type TenantStatus = "active" | "suspended" | "provisioning";

export interface Tenant {
  id: ID;
  name: string;
  region: string;
  plan: PlanTier;
  status: TenantStatus;
  usersCount: number;
  createdAt: ISODateString;
}

export interface TenantService {
  list(params?: QueryParams): Promise<Paginated<Tenant>>;
  suspend(id: ID): Promise<Tenant>;
  activate(id: ID): Promise<Tenant>;
}

/* --------------------------------------------------------------- backups */

export type BackupStatus = "queued" | "running" | "completed" | "failed";

export interface BackupRecord {
  id: ID;
  label: string;
  status: BackupStatus;
  sizeBytes?: number;
  createdAt: ISODateString;
  completedAt?: ISODateString;
  triggeredBy: string;
}

export interface BackupService {
  list(): Promise<BackupRecord[]>;
  create(label: string): Promise<BackupRecord>;
  restore(id: ID): Promise<void>;
}

/* -------------------------------------------------------------- approvals */

export type SettingApprovalStatus = "pending" | "approved" | "rejected";

export interface ApprovalRequest {
  id: ID;
  area: string;
  summary: string;
  requestedBy: string;
  requestedAt: ISODateString;
  status: SettingApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: ISODateString;
  reason?: string;
}

export interface SettingApprovalService {
  list(params?: QueryParams): Promise<Paginated<ApprovalRequest>>;
  approve(id: ID, reason?: string): Promise<ApprovalRequest>;
  reject(id: ID, reason: string): Promise<ApprovalRequest>;
}

export type { IntegrationCategory, NotificationType };
