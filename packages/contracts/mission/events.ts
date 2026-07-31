import type { DomainEvent } from "../common/messaging";
import type { ID } from "../common/primitives";

export type MissionStartedEvent = DomainEvent<"mission.started", { missionId: ID }>;
export type MissionStageAdvancedEvent = DomainEvent<"mission.stageAdvanced", { missionId: ID; stageId: ID }>;
export type MissionCompletedEvent = DomainEvent<"mission.completed", { missionId: ID }>;
export type MissionFailedEvent = DomainEvent<"mission.failed", { missionId: ID; reason: string }>;
export type ActionDispatchedEvent = DomainEvent<"mission.actionDispatched", { actionId: ID }>;

export type MissionEvent =
  | MissionStartedEvent
  | MissionStageAdvancedEvent
  | MissionCompletedEvent
  | MissionFailedEvent
  | ActionDispatchedEvent;
