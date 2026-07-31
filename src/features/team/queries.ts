/**
 * TanStack Query options for Team Management.
 * Every option resolves a shared service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import { invitationService, permissionMatrixService, teamGroupService, teamMemberService } from "@/services/team";

const key = (...parts: unknown[]) => ["team", ...parts];

export const membersQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("members", params), queryFn: () => teamMemberService.list(params) });

export const memberQuery = (id: ID) =>
  queryOptions({ queryKey: key("members", id), queryFn: () => teamMemberService.getById(id), enabled: Boolean(id) });

export const memberFacetsQuery = () =>
  queryOptions({ queryKey: key("members", "facets"), queryFn: () => teamMemberService.facets() });

export const memberActivityQuery = (id: ID) =>
  queryOptions({
    queryKey: key("members", id, "activity"),
    queryFn: () => teamMemberService.activity(id),
    enabled: Boolean(id),
  });

export const recentActivityQuery = (limit = 30) =>
  queryOptions({ queryKey: key("activity", "recent", limit), queryFn: () => teamMemberService.recentActivity(limit) });

export const memberCommentsQuery = (id: ID) =>
  queryOptions({
    queryKey: key("members", id, "comments"),
    queryFn: () => teamMemberService.comments(id),
    enabled: Boolean(id),
  });

export const memberAttachmentsQuery = (id: ID) =>
  queryOptions({
    queryKey: key("members", id, "attachments"),
    queryFn: () => teamMemberService.attachments(id),
    enabled: Boolean(id),
  });

export const teamGroupsQuery = () =>
  queryOptions({ queryKey: key("groups"), queryFn: () => teamGroupService.list() });

export const invitationsQuery = () =>
  queryOptions({ queryKey: key("invitations"), queryFn: () => invitationService.list() });

export const permissionMatrixQuery = () =>
  queryOptions({ queryKey: key("permissions", "matrix"), queryFn: () => permissionMatrixService.matrix() });
