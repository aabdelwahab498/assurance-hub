/**
 * Auth domain models: session, principal, tenant/workspace membership,
 * credentials, MFA. Framework-free.
 */
import type { AuditableEntity, ID, ISODateString } from "../common/primitives";
import type { Permission, UserRole } from "../common/enums";
import type { MfaMethod, MfaStatus, SessionStatus } from "./enums";

/** The authenticated identity, decoupled from any single tenant/workspace. */
export interface UserPrincipal extends AuditableEntity {
  email: string;
  name: string;
  avatarUrl?: string;
  status: "active" | "invited" | "suspended" | "disabled";
  primaryTenantId: ID;
  memberships: TenantMembership[];
  mfa: MfaEnrollment;
  lastLoginAt?: ISODateString;
}

/** Binds a user to a tenant + role, and to zero or more workspaces within it. */
export interface TenantMembership {
  tenantId: ID;
  tenantName: string;
  role: UserRole;
  permissions: Permission[];
  workspaceIds: ID[];
  joinedAt: ISODateString;
}

export interface MfaEnrollment {
  status: MfaStatus;
  methods: MfaMethod[];
  preferredMethod?: MfaMethod;
  enrolledAt?: ISODateString;
}

/** A live authenticated session bound to a single tenant + workspace context. */
export interface Session {
  id: ID;
  userId: ID;
  tenantId: ID;
  workspaceId?: ID;
  status: SessionStatus;
  accessToken: string;
  refreshToken: string;
  issuedAt: ISODateString;
  expiresAt: ISODateString;
  ipAddress?: string;
  userAgent?: string;
}

/** Aggregate root: the caller's fully-resolved authorization context. */
export interface AuthContext {
  principal: UserPrincipal;
  session: Session;
  activeTenantId: ID;
  activeWorkspaceId?: ID;
  effectivePermissions: Permission[];
}

export interface Credential {
  userId: ID;
  passwordUpdatedAt?: ISODateString;
  requiresPasswordReset: boolean;
}

export interface PermissionClaim {
  permission: Permission;
  scope: "tenant" | "workspace" | "project";
  scopeId?: ID;
}
