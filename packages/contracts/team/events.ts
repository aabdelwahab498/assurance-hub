/** Team Management — domain events. */
import type { DomainEvent, ID, UserRole } from "../common";
import type { MemberStatus } from "./enums";

export type MemberRoleChangedEvent = DomainEvent<"team.member.roleChanged", { memberId: ID; from: UserRole; to: UserRole }>;
export type MemberStatusChangedEvent = DomainEvent<"team.member.statusChanged", { memberId: ID; from: MemberStatus; to: MemberStatus }>;
export type MemberInvitedEvent = DomainEvent<"team.invitation.sent", { invitationId: ID; email: string }>;
export type InvitationRevokedEvent = DomainEvent<"team.invitation.revoked", { invitationId: ID }>;

export type TeamEvent = MemberRoleChangedEvent | MemberStatusChangedEvent | MemberInvitedEvent | InvitationRevokedEvent;
