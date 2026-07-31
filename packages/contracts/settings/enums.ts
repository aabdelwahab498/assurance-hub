/** Platform Settings — enums. */
export type { IntegrationCategory, NotificationType } from "../common";

export const NotificationChannel = {
  Email: "email",
  InApp: "in-app",
  Slack: "slack",
  Webhook: "webhook",
} as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const PlanTier = {
  Trial: "trial",
  Team: "team",
  Business: "business",
  Enterprise: "enterprise",
} as const;
export type PlanTier = (typeof PlanTier)[keyof typeof PlanTier];

export const SubscriptionStatus = {
  Active: "active",
  Trialing: "trialing",
  PastDue: "past_due",
  Canceled: "canceled",
} as const;
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const FeatureFlagAudience = {
  All: "all",
  Beta: "beta",
  Internal: "internal",
} as const;
export type FeatureFlagAudience = (typeof FeatureFlagAudience)[keyof typeof FeatureFlagAudience];

export const TenantStatus = {
  Active: "active",
  Suspended: "suspended",
  Provisioning: "provisioning",
} as const;
export type TenantStatus = (typeof TenantStatus)[keyof typeof TenantStatus];

export const BackupStatus = {
  Queued: "queued",
  Running: "running",
  Completed: "completed",
  Failed: "failed",
} as const;
export type BackupStatus = (typeof BackupStatus)[keyof typeof BackupStatus];

export const SettingApprovalStatus = {
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
} as const;
export type SettingApprovalStatus = (typeof SettingApprovalStatus)[keyof typeof SettingApprovalStatus];
