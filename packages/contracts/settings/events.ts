/** Platform Settings — domain events. */
import type { DomainEvent, ID } from "../common";
import type { PlanTier, SettingApprovalStatus, TenantStatus } from "./enums";

export type OrganizationUpdatedEvent = DomainEvent<"settings.organization.updated", { fields: string[] }>;
export type ApiKeyRotatedEvent = DomainEvent<"settings.apiKeys.rotated", { apiKeyId: ID }>;
export type SubscriptionTierChangedEvent = DomainEvent<"settings.subscription.tierChanged", { from: PlanTier; to: PlanTier }>;
export type TenantStatusChangedEvent = DomainEvent<"settings.tenants.statusChanged", { tenantId: ID; from: TenantStatus; to: TenantStatus }>;
export type SettingApprovalDecidedEvent = DomainEvent<"settings.approvals.decided", { requestId: ID; status: SettingApprovalStatus }>;

export type SettingsEvent =
  | OrganizationUpdatedEvent | ApiKeyRotatedEvent | SubscriptionTierChangedEvent
  | TenantStatusChangedEvent | SettingApprovalDecidedEvent;
