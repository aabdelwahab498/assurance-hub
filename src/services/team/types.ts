/**
 * Team Management — domain models and service contracts.
 * INTERFACES ONLY. Shaped so an ASP.NET Core API can satisfy them verbatim.
 */
import type { Permission, UserRole } from "@/shared/enums";
import type { AuditLog, ID, ISODateString, Paginated, QueryParams } from "@/shared/types";

export type MemberStatus = "active" | "invited" | "suspended";

export interface TeamMember {
  id: ID;
  name: string;
  email: string;
  avatarUrl?: string;
  role: UserRole;
  teamIds: ID[];
  teamNames: string[];
  status: MemberStatus;
  title?: string;
  lastActiveAt?: ISODateString;
  createdAt: ISODateString;
}

export interface TeamGroup {
  id: ID;
  name: string;
  description?: string;
  memberCount: number;
}

export interface PendingInvitation {
  id: ID;
  email: string;
  role: UserRole;
  teamIds: ID[];
  teamNames: string[];
  invitedBy: string;
  invitedAt: ISODateString;
  expiresAt: ISODateString;
  status: "pending" | "expired";
}

export interface InviteDraft {
  email: string;
  role: UserRole;
  teamIds: string[];
}

export interface RolePermissionMatrixEntry {
  role: UserRole;
  permissions: Permission[];
}

export interface MemberActivityEntry {
  id: ID;
  memberId: ID;
  action: string;
  detail: string;
  createdAt: ISODateString;
}

export interface TeamMemberService {
  list(params?: QueryParams): Promise<Paginated<TeamMember>>;
  getById(id: ID): Promise<TeamMember>;
  facets(): Promise<{ roles: { value: string; count: number }[]; statuses: { value: string; count: number }[] }>;
  updateRole(ids: ID[], role: UserRole): Promise<void>;
  setStatus(ids: ID[], status: MemberStatus): Promise<void>;
  remove(ids: ID[]): Promise<void>;
  activity(id: ID): Promise<MemberActivityEntry[]>;
}

export interface TeamGroupService {
  list(): Promise<TeamGroup[]>;
}

export interface InvitationService {
  list(): Promise<PendingInvitation[]>;
  invite(draft: InviteDraft): Promise<PendingInvitation>;
  resend(id: ID): Promise<PendingInvitation>;
  revoke(id: ID): Promise<void>;
}

export interface PermissionMatrixService {
  matrix(): Promise<RolePermissionMatrixEntry[]>;
  togglePermission(role: UserRole, permission: Permission, enabled: boolean): Promise<RolePermissionMatrixEntry>;
}

export type { AuditLog };
