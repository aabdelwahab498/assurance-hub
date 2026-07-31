/**
 * Workspace domain models: tenancy root, members, settings, quotas.
 * Every aggregate root carries a `tenantId` to enforce multi-tenant isolation.
 */
import type { AuditableEntity, ID, ISODateString } from "../common/primitives";
import type { UserRole } from "../common/enums";
import type { WorkspaceMemberStatus, WorkspacePlan } from "./enums";

/** Tenant aggregate root — the top-level isolation boundary. */
export interface Tenant extends AuditableEntity {
  name: string;
  slug: string;
  plan: WorkspacePlan;
  seats: number;
  seatsUsed: number;
  region: string;
  ssoEnabled: boolean;
}

/** Workspace aggregate root — always scoped to exactly one tenant. */
export interface Workspace extends AuditableEntity {
  tenantId: ID;
  name: string;
  slug: string;
  description?: string;
  projectIds: ID[];
  settings: WorkspaceSettings;
  quotas: WorkspaceQuotas;
}

export interface WorkspaceMember {
  id: ID;
  tenantId: ID;
  workspaceId: ID;
  userId: ID;
  name: string;
  email: string;
  role: UserRole;
  status: WorkspaceMemberStatus;
  invitedAt?: ISODateString;
  joinedAt?: ISODateString;
}

export interface WorkspaceSettings {
  defaultEnvironmentId?: ID;
  allowGuestAccess: boolean;
  requireMfa: boolean;
  dataRetentionDays: number;
  timezone: string;
}

export interface WorkspaceQuotas {
  maxProjects: number;
  maxMembers: number;
  maxScansPerMonth: number;
  storageGb: number;
  usedStorageGb: number;
}

export interface WorkspaceInvitation {
  id: ID;
  tenantId: ID;
  workspaceId: ID;
  email: string;
  role: UserRole;
  invitedBy: ID;
  expiresAt: ISODateString;
  status: "pending" | "accepted" | "revoked" | "expired";
}
