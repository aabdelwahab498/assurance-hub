/** Workspace write-intent commands. */
import type { Command } from "../common/messaging";
import type { CreateWorkspaceRequest, InviteMemberRequest, UpdateMemberRoleRequest, UpdateWorkspaceRequest } from "./dtos";

export type CreateWorkspaceCommand = Command<"workspace.create", CreateWorkspaceRequest>;
export type UpdateWorkspaceCommand = Command<"workspace.update", { workspaceId: string } & UpdateWorkspaceRequest>;
export type ArchiveWorkspaceCommand = Command<"workspace.archive", { workspaceId: string }>;
export type InviteMemberCommand = Command<"workspace.inviteMember", { workspaceId: string } & InviteMemberRequest>;
export type RemoveMemberCommand = Command<"workspace.removeMember", { workspaceId: string; memberId: string }>;
export type UpdateMemberRoleCommand = Command<"workspace.updateMemberRole", { workspaceId: string; memberId: string } & UpdateMemberRoleRequest>;

export type WorkspaceCommand =
  | CreateWorkspaceCommand
  | UpdateWorkspaceCommand
  | ArchiveWorkspaceCommand
  | InviteMemberCommand
  | RemoveMemberCommand
  | UpdateMemberRoleCommand;
