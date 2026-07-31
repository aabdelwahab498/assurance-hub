/** Workspace domain events. */
import type { DomainEvent } from "../common/messaging";
import type { ID } from "../common/primitives";

export type WorkspaceCreatedEvent = DomainEvent<"workspace.created", { workspaceId: ID }>;
export type WorkspaceUpdatedEvent = DomainEvent<"workspace.updated", { workspaceId: ID }>;
export type WorkspaceArchivedEvent = DomainEvent<"workspace.archived", { workspaceId: ID }>;
export type MemberInvitedEvent = DomainEvent<"workspace.memberInvited", { workspaceId: ID; email: string }>;
export type MemberJoinedEvent = DomainEvent<"workspace.memberJoined", { workspaceId: ID; memberId: ID }>;
export type MemberRemovedEvent = DomainEvent<"workspace.memberRemoved", { workspaceId: ID; memberId: ID }>;
export type QuotaExceededEvent = DomainEvent<"workspace.quotaExceeded", { workspaceId: ID; quota: string }>;

export type WorkspaceEvent =
  | WorkspaceCreatedEvent
  | WorkspaceUpdatedEvent
  | WorkspaceArchivedEvent
  | MemberInvitedEvent
  | MemberJoinedEvent
  | MemberRemovedEvent
  | QuotaExceededEvent;
