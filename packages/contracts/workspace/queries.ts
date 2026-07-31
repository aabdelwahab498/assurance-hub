/** Workspace read-intent queries. */
import type { Query } from "../common/messaging";
import type { ListWorkspacesQueryParams } from "./dtos";

export type ListWorkspacesQuery = Query<"workspace.list", ListWorkspacesQueryParams>;
export type GetWorkspaceQuery = Query<"workspace.getById", { workspaceId: string }>;
export type ListWorkspaceMembersQuery = Query<"workspace.listMembers", { workspaceId: string }>;
export type GetWorkspaceQuotaUsageQuery = Query<"workspace.getQuotaUsage", { workspaceId: string }>;

export type WorkspaceQuery =
  | ListWorkspacesQuery
  | GetWorkspaceQuery
  | ListWorkspaceMembersQuery
  | GetWorkspaceQuotaUsageQuery;
