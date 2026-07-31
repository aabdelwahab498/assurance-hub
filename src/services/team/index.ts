import { paginateItems, applyQuery } from "../core/repository";
import { request } from "../http";
import type { Permission, UserRole } from "@/shared/enums";
import type { ID, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  InvitationService,
  InviteDraft,
  MemberActivityEntry,
  MemberStatus,
  PendingInvitation,
  PermissionMatrixService,
  RolePermissionMatrixEntry,
  TeamGroup,
  TeamGroupService,
  TeamMember,
  TeamMemberService,
} from "./types";

let members: TeamMember[] = [...db.teamMembers];
let invitations: PendingInvitation[] = [...db.pendingInvitations];
let matrix: RolePermissionMatrixEntry[] = db.rolePermissionMatrix.map((e) => ({ ...e, permissions: [...e.permissions] }));

export const teamMemberService: TeamMemberService = {
  list: (params = {}) =>
    request("/team/members", () => {
      const filtered = applyQuery(members, params, ["name", "email", "teamNames"], ["role", "status"]);
      return paginateItems(filtered, params, 10);
    }),
  getById: (id) =>
    request(`/team/members/${id}`, () => {
      const found = members.find((m) => m.id === id);
      if (!found) throw new Error(`Member "${id}" was not found.`);
      return found;
    }),
  facets: () =>
    request("/team/members/facets", () => ({
      roles: [...new Set(members.map((m) => m.role))].map((value) => ({ value, count: members.filter((m) => m.role === value).length })),
      statuses: [...new Set(members.map((m) => m.status))].map((value) => ({ value, count: members.filter((m) => m.status === value).length })),
    })),
  updateRole: (ids, role: UserRole) =>
    request("/team/members/role", () => {
      members = members.map((m) => (ids.includes(m.id) ? { ...m, role } : m));
    }),
  setStatus: (ids, status) =>
    request("/team/members/status", () => {
      members = members.map((m) => (ids.includes(m.id) ? { ...m, status } : m));
    }),
  remove: (ids) =>
    request("/team/members/remove", () => {
      members = members.filter((m) => !ids.includes(m.id));
    }),
  activity: (id) => request(`/team/members/${id}/activity`, () => db.memberActivity[id] ?? []),
};

export const teamGroupService: TeamGroupService = {
  list: () => request("/team/groups", () => db.teamGroups),
};

export const invitationService: InvitationService = {
  list: () => request("/team/invitations", () => invitations),
  invite: (draft) =>
    request("/team/invitations", () => {
      const teamNames = draft.teamIds.map((id) => db.teamGroups.find((t) => t.id === id)?.name ?? id);
      const entry: PendingInvitation = {
        id: `inv-${Date.now().toString(36)}`,
        email: draft.email,
        role: draft.role,
        teamIds: draft.teamIds,
        teamNames,
        invitedBy: "You",
        invitedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
        status: "pending",
      };
      invitations = [entry, ...invitations];
      return entry;
    }),
  resend: (id) =>
    request(`/team/invitations/${id}/resend`, () => {
      let updated: PendingInvitation | undefined;
      invitations = invitations.map((inv) => {
        if (inv.id !== id) return inv;
        updated = { ...inv, invitedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(), status: "pending" };
        return updated;
      });
      if (!updated) throw new Error(`Invitation "${id}" was not found.`);
      return updated;
    }),
  revoke: (id) =>
    request(`/team/invitations/${id}`, () => {
      invitations = invitations.filter((inv) => inv.id !== id);
    }),
};

export const permissionMatrixService: PermissionMatrixService = {
  matrix: () => request("/team/permissions", () => matrix),
  togglePermission: (role, permission, enabled) =>
    request("/team/permissions/toggle", () => {
      let updated: RolePermissionMatrixEntry | undefined;
      matrix = matrix.map((entry) => {
        if (entry.role !== role) return entry;
        updated = {
          ...entry,
          permissions: enabled ? [...new Set([...entry.permissions, permission])] : entry.permissions.filter((p) => p !== permission),
        };
        return updated;
      });
      if (!updated) throw new Error(`Role "${role}" was not found.`);
      return updated;
    }),
};

export * from "./types";
