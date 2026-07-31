/** Platform Settings — domain models. */
import type { AuditLog, ID, ISODateString, Integration, ThemeMode } from "../common";
import type {
  BackupStatus, FeatureFlagAudience, NotificationChannel, PlanTier, SettingApprovalStatus, SubscriptionStatus, TenantStatus,
} from "./enums";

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

export interface SecuritySettings {
  ssoEnforced: boolean;
  mfaRequired: boolean;
  passwordMinLength: number;
  sessionTimeoutMinutes: number;
  ipAllowlist: string[];
  auditRetentionDays: number;
}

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

export interface UsageQuota {
  id: ID;
  metric: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
}

export interface FeatureFlagSetting {
  id: ID;
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  rolloutPercent: number;
  audience: FeatureFlagAudience;
}

export interface Tenant {
  id: ID;
  name: string;
  region: string;
  plan: PlanTier;
  status: TenantStatus;
  usersCount: number;
  createdAt: ISODateString;
}

export interface BackupRecord {
  id: ID;
  label: string;
  status: BackupStatus;
  sizeBytes?: number;
  createdAt: ISODateString;
  completedAt?: ISODateString;
  triggeredBy: string;
}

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

export type { AuditLog, Integration };
