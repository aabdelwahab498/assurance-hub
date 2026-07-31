/** Team Management — commands. */
import type { Command, ID, Permission, UserRole } from "../common";
import type { MemberStatus } from "./enums";
import type { AttachmentDraft, InviteDraft } from "./dtos";

export type UpdateMemberRoleCommand = Command<"team.member.updateRole", { ids: ID[]; role: UserRole }>;
export type SetMemberStatusCommand = Command<"team.member.setStatus", { ids: ID[]; status: MemberStatus }>;
export type RemoveMembersCommand = Command<"team.member.remove", { ids: ID[] }>;
export type AddMemberCommentCommand = Command<"team.member.addComment", { id: ID; body: string }>;
export type ResolveMemberCommentCommand = Command<"team.member.resolveComment", { id: ID; commentId: ID; resolved: boolean }>;
export type AddMemberAttachmentCommand = Command<"team.member.addAttachment", { id: ID; draft: AttachmentDraft }>;
export type RemoveMemberAttachmentCommand = Command<"team.member.removeAttachment", { id: ID; attachmentId: ID }>;
export type InviteMemberCommand = Command<"team.invitation.invite", { draft: InviteDraft }>;
export type ResendInvitationCommand = Command<"team.invitation.resend", { id: ID }>;
export type RevokeInvitationCommand = Command<"team.invitation.revoke", { id: ID }>;
export type BulkRevokeInvitationsCommand = Command<"team.invitation.bulkRevoke", { ids: ID[] }>;
export type TogglePermissionCommand = Command<"team.permissions.toggle", { role: UserRole; permission: Permission; enabled: boolean }>;

export type TeamCommand =
  | UpdateMemberRoleCommand | SetMemberStatusCommand | RemoveMembersCommand | AddMemberCommentCommand
  | ResolveMemberCommentCommand | AddMemberAttachmentCommand | RemoveMemberAttachmentCommand
  | InviteMemberCommand | ResendInvitationCommand | RevokeInvitationCommand
  | BulkRevokeInvitationsCommand | TogglePermissionCommand;
