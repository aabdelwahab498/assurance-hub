/** Project domain events. */
import type { DomainEvent } from "../common/messaging";
import type { ID } from "../common/primitives";

export type ProjectCreatedEvent = DomainEvent<"project.created", { projectId: ID }>;
export type ProjectUpdatedEvent = DomainEvent<"project.updated", { projectId: ID }>;
export type ProjectArchivedEvent = DomainEvent<"project.archived", { projectId: ID }>;
export type ProjectScoreChangedEvent = DomainEvent<
  "project.scoreChanged",
  { projectId: ID; qualityScore: number; securityScore: number }
>;

export type ProjectEvent =
  | ProjectCreatedEvent
  | ProjectUpdatedEvent
  | ProjectArchivedEvent
  | ProjectScoreChangedEvent;
