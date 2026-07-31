/** Team Management — domain models. */
import type { AuditLog, ID, ISODateString, Permission, UserRole } from "../common";
import type { InvitationStatus, MemberStatus } from "./enums";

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
  status: InvitationStatus;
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

export interface Comment {
  id: ID;
  entityType: string;
  entityId: ID;
  authorId: ID;
  authorName: string;
  authorAvatarUrl?: string;
  body: string;
  mentions: ID[];
  attachmentIds: ID[];
  resolved: boolean;
  parentId?: ID;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Attachment {
  id: ID;
  entityType: string;
  entityId: ID;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  url: string;
  uploadedBy: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type { AuditLog };
