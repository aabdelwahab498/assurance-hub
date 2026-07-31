/** Team Management — queries. */
import type { ID, Query, QueryParams } from "../common";

export type ListTeamMembersQuery = Query<"team.members.list", { params?: QueryParams }>;
export type GetTeamMemberByIdQuery = Query<"team.members.getById", { id: ID }>;
export type GetMemberFacetsQuery = Query<"team.members.facets", Record<string, never>>;
export type GetMemberActivityQuery = Query<"team.members.activity", { id: ID }>;
export type GetRecentMemberActivityQuery = Query<"team.members.recentActivity", { limit?: number }>;
export type ListTeamGroupsQuery = Query<"team.groups.list", Record<string, never>>;
export type ListInvitationsQuery = Query<"team.invitations.list", Record<string, never>>;
export type GetPermissionMatrixQuery = Query<"team.permissions.matrix", Record<string, never>>;

export type TeamQuery =
  | ListTeamMembersQuery | GetTeamMemberByIdQuery | GetMemberFacetsQuery | GetMemberActivityQuery
  | GetRecentMemberActivityQuery | ListTeamGroupsQuery | ListInvitationsQuery | GetPermissionMatrixQuery;
