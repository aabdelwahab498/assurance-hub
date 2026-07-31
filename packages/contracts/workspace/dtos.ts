/** Workspace request/response DTOs. */
import type { ID } from "../common/primitives";
import type { Paginated, QueryParams } from "../common/primitives";
import type { UserRole } from "../common/enums";
import type { Workspace, WorkspaceMember, WorkspaceQuotas, WorkspaceSettings } from "./models";

export interface CreateWorkspaceRequest {
  tenantId: ID;
  name: string;
  slug: string;
  description?: string;
}

export interface UpdateWorkspaceRequest {
  name?: string;
  description?: string;
  settings?: Partial<WorkspaceSettings>;
}

export interface InviteMemberRequest {
  email: string;
  role: UserRole;
}

export interface UpdateMemberRoleRequest {
  role: UserRole;
}

export interface ListWorkspacesQueryParams extends QueryParams {
  tenantId?: ID;
}

export type ListWorkspacesResponse = Paginated<Workspace>;
export type ListWorkspaceMembersResponse = Paginated<WorkspaceMember>;

export interface WorkspaceQuotaUsageResponse {
  quotas: WorkspaceQuotas;
  overLimit: boolean;
}
