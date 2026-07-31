/** Workspace-module-specific enums. */
export { UserRole, Permission } from "../common/enums";

export const WorkspacePlan = {
  Trial: "trial",
  Team: "team",
  Business: "business",
  Enterprise: "enterprise",
} as const;
export type WorkspacePlan = (typeof WorkspacePlan)[keyof typeof WorkspacePlan];

export const WorkspaceMemberStatus = {
  Active: "active",
  Invited: "invited",
  Suspended: "suspended",
} as const;
export type WorkspaceMemberStatus = (typeof WorkspaceMemberStatus)[keyof typeof WorkspaceMemberStatus];
