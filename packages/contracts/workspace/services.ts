/** Workspace service interfaces. Documentation-only — no implementations. */
import type { ID } from "../common/primitives";
import type { Workspace, WorkspaceMember } from "./models";
import type {
  CreateWorkspaceRequest,
  InviteMemberRequest,
  ListWorkspaceMembersResponse,
  ListWorkspacesQueryParams,
  ListWorkspacesResponse,
  UpdateMemberRoleRequest,
  UpdateWorkspaceRequest,
  WorkspaceQuotaUsageResponse,
} from "./dtos";

export interface WorkspaceService {
  /**
   * Required permission: `Permission.ProjectRead` (workspace visibility scoped to tenant membership).
   * REST endpoint: `GET /api/v1/workspaces`
   */
  list(params?: ListWorkspacesQueryParams): Promise<ListWorkspacesResponse>;

  /**
   * Required permission: `Permission.ProjectRead`.
   * REST endpoint: `GET /api/v1/workspaces/{workspaceId}`
   */
  getById(workspaceId: ID): Promise<Workspace>;

  /**
   * Required permission: `Permission.SettingsManage`.
   * REST endpoint: `POST /api/v1/workspaces`
   */
  create(request: CreateWorkspaceRequest): Promise<Workspace>;

  /**
   * Required permission: `Permission.SettingsManage`.
   * REST endpoint: `PATCH /api/v1/workspaces/{workspaceId}`
   */
  update(workspaceId: ID, request: UpdateWorkspaceRequest): Promise<Workspace>;

  /**
   * Required permission: `Permission.ProjectDelete`.
   * REST endpoint: `POST /api/v1/workspaces/{workspaceId}/archive`
   */
  archive(workspaceId: ID): Promise<void>;

  /**
   * Required permission: `Permission.TeamManage`.
   * REST endpoint: `GET /api/v1/workspaces/{workspaceId}/members`
   */
  listMembers(workspaceId: ID): Promise<ListWorkspaceMembersResponse>;

  /**
   * Required permission: `Permission.TeamManage`.
   * REST endpoint: `POST /api/v1/workspaces/{workspaceId}/members/invite`
   */
  inviteMember(workspaceId: ID, request: InviteMemberRequest): Promise<WorkspaceMember>;

  /**
   * Required permission: `Permission.TeamManage`.
   * REST endpoint: `DELETE /api/v1/workspaces/{workspaceId}/members/{memberId}`
   */
  removeMember(workspaceId: ID, memberId: ID): Promise<void>;

  /**
   * Required permission: `Permission.TeamManage`.
   * REST endpoint: `PATCH /api/v1/workspaces/{workspaceId}/members/{memberId}/role`
   */
  updateMemberRole(workspaceId: ID, memberId: ID, request: UpdateMemberRoleRequest): Promise<WorkspaceMember>;

  /**
   * Required permission: `Permission.SettingsManage`.
   * REST endpoint: `GET /api/v1/workspaces/{workspaceId}/quotas`
   */
  getQuotaUsage(workspaceId: ID): Promise<WorkspaceQuotaUsageResponse>;
}
