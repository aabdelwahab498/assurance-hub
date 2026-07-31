/** Team Management — enums. */
export const MemberStatus = {
  Active: "active",
  Invited: "invited",
  Suspended: "suspended",
} as const;
export type MemberStatus = (typeof MemberStatus)[keyof typeof MemberStatus];

export const InvitationStatus = {
  Pending: "pending",
  Expired: "expired",
} as const;
export type InvitationStatus = (typeof InvitationStatus)[keyof typeof InvitationStatus];
