/** Team Management — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, Paginated, Permission, QueryParams, UserRole } from "../common";
import type { MemberStatus } from "./enums";
import type { AttachmentDraft, InviteDraft, MemberFacetsDto } from "./dtos";
import type { Attachment, Comment, MemberActivityEntry, PendingInvitation, RolePermissionMatrixEntry, TeamGroup, TeamMember } from "./models";

export interface TeamMemberService {
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members` */
  list(params?: QueryParams): Promise<Paginated<TeamMember>>;
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members/{id}` */
  getById(id: ID): Promise<TeamMember>;
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members/facets` */
  facets(): Promise<MemberFacetsDto>;
  /** Requires `Permission.TeamManage`. `PATCH /api/v1/team/members/role` */
  updateRole(ids: ID[], role: UserRole): Promise<void>;
  /** Requires `Permission.TeamManage`. `PATCH /api/v1/team/members/status` */
  setStatus(ids: ID[], status: MemberStatus): Promise<void>;
  /** Requires `Permission.TeamManage`. `POST /api/v1/team/members/remove` */
  remove(ids: ID[]): Promise<void>;
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members/{id}/activity` */
  activity(id: ID): Promise<MemberActivityEntry[]>;
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members/activity/recent` */
  recentActivity(limit?: number): Promise<MemberActivityEntry[]>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/team/members/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members/{id}/comments` */
  comments(id: ID): Promise<Comment[]>;
  /** Requires `Permission.TeamManage`. `POST /api/v1/team/members/{id}/comments` */
  addComment(id: ID, body: string): Promise<Comment>;
  /** Requires `Permission.TeamManage`. `PATCH /api/v1/team/members/{id}/comments/{commentId}` */
  resolveComment(id: ID, commentId: ID, resolved: boolean): Promise<Comment>;
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/members/{id}/attachments` */
  attachments(id: ID): Promise<Attachment[]>;
  /** Requires `Permission.TeamManage`. `POST /api/v1/team/members/{id}/attachments` */
  addAttachment(id: ID, draft: AttachmentDraft): Promise<Attachment>;
  /** Requires `Permission.TeamManage`. `DELETE /api/v1/team/members/{id}/attachments/{attachmentId}` */
  removeAttachment(id: ID, attachmentId: ID): Promise<void>;
}

export interface TeamGroupService {
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/groups` */
  list(): Promise<TeamGroup[]>;
}

export interface InvitationService {
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/invitations` */
  list(): Promise<PendingInvitation[]>;
  /** Requires `Permission.TeamManage`. `POST /api/v1/team/invitations` */
  invite(draft: InviteDraft): Promise<PendingInvitation>;
  /** Requires `Permission.TeamManage`. `POST /api/v1/team/invitations/{id}/resend` */
  resend(id: ID): Promise<PendingInvitation>;
  /** Requires `Permission.TeamManage`. `DELETE /api/v1/team/invitations/{id}` */
  revoke(id: ID): Promise<void>;
  /** Requires `Permission.TeamManage`. `POST /api/v1/team/invitations/bulk-revoke` */
  bulkRevoke(ids: ID[]): Promise<void>;
}

export interface PermissionMatrixService {
  /** Requires `Permission.TeamManage`. `GET /api/v1/team/permissions/matrix` */
  matrix(): Promise<RolePermissionMatrixEntry[]>;
  /** Requires `Permission.TeamManage`. `PATCH /api/v1/team/permissions/matrix` */
  togglePermission(role: UserRole, permission: Permission, enabled: boolean): Promise<RolePermissionMatrixEntry>;
}
