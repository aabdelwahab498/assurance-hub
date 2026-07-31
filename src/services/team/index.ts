import { paginateItems, applyQuery, toCsvBlob } from "../core/repository";
import { request } from "../http";
import type { ExportFormat, Permission, UserRole } from "@/shared/enums";
import type { Attachment, Comment, ID, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  AttachmentDraft,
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
let comments: Record<string, Comment[]> = Object.fromEntries(
  Object.entries(db.memberComments).map(([id, list]) => [id, [...list]]),
);
let attachments: Record<string, Attachment[]> = Object.fromEntries(
  Object.entries(db.memberAttachments).map(([id, list]) => [id, [...list]]),
);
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
  recentActivity: (limit = 20) =>
    request("/team/members/activity/recent", () =>
      Object.values(db.memberActivity)
        .flat()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, limit),
    ),
  export: (params, format: ExportFormat) =>
    request("/team/members/export", () => {
      const rows = applyQuery(members, params, ["name", "email", "teamNames"], ["role", "status"]).map((m) => ({
        name: m.name,
        email: m.email,
        role: m.role,
        status: m.status,
        teams: m.teamNames.join("; "),
        title: m.title ?? "",
        lastActiveAt: m.lastActiveAt ?? "",
      }));
      return format === "json" ? new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }) : toCsvBlob(rows);
    }),
  comments: (id) => request(`/team/members/${id}/comments`, () => comments[id] ?? []),
  addComment: (id, body) =>
    request(`/team/members/${id}/comments`, () => {
      const entry: Comment = {
        id: `cmt-${Date.now().toString(36)}`,
        entityType: "team-member",
        entityId: id,
        authorId: "usr-me",
        authorName: "You",
        body,
        mentions: [],
        attachmentIds: [],
        resolved: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      comments = { ...comments, [id]: [...(comments[id] ?? []), entry] };
      return entry;
    }),
  resolveComment: (id, commentId, resolved) =>
    request(`/team/members/${id}/comments/${commentId}`, () => {
      let updated: Comment | undefined;
      comments = {
        ...comments,
        [id]: (comments[id] ?? []).map((c) => {
          if (c.id !== commentId) return c;
          updated = { ...c, resolved, updatedAt: new Date().toISOString() };
          return updated;
        }),
      };
      if (!updated) throw new Error(`Comment "${commentId}" was not found.`);
      return updated;
    }),
  attachments: (id) => request(`/team/members/${id}/attachments`, () => attachments[id] ?? []),
  addAttachment: (id, draft: AttachmentDraft) =>
    request(`/team/members/${id}/attachments`, () => {
      const entry: Attachment = {
        id: `att-${Date.now().toString(36)}`,
        entityType: "team-member",
        entityId: id,
        fileName: draft.fileName,
        contentType: draft.contentType,
        sizeBytes: draft.sizeBytes,
        url: "#",
        uploadedBy: "You",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      attachments = { ...attachments, [id]: [...(attachments[id] ?? []), entry] };
      return entry;
    }),
  removeAttachment: (id, attachmentId) =>
    request(`/team/members/${id}/attachments/${attachmentId}`, () => {
      attachments = { ...attachments, [id]: (attachments[id] ?? []).filter((a) => a.id !== attachmentId) };
    }),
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
  bulkRevoke: (ids) =>
    request("/team/invitations/bulk-revoke", () => {
      const set = new Set(ids);
      invitations = invitations.filter((inv) => !set.has(inv.id));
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
