/** Automation module — domain events. */
import type { DomainEvent, ID } from "../common";
import type { ExecutionState, ResultStatus } from "./enums";

export type SuiteCreatedEvent = DomainEvent<"automation.suite.created", { suiteId: ID }>;
export type SuiteUpdatedEvent = DomainEvent<"automation.suite.updated", { suiteId: ID }>;
export type SuiteDeletedEvent = DomainEvent<"automation.suite.deleted", { suiteId: ID }>;

export type CaseCreatedEvent = DomainEvent<"automation.case.created", { caseId: ID; suiteId: ID }>;
export type CaseUpdatedEvent = DomainEvent<"automation.case.updated", { caseId: ID }>;
export type CaseDeletedEvent = DomainEvent<"automation.case.deleted", { caseId: ID }>;

export type RunQueuedEvent = DomainEvent<"automation.run.queued", { runId: ID }>;
export type RunStateChangedEvent = DomainEvent<"automation.run.stateChanged", { runId: ID; state: ExecutionState }>;
export type RunCompletedEvent = DomainEvent<
  "automation.run.completed",
  { runId: ID; result: ResultStatus; durationMs: number }
>;
export type RunCancelledEvent = DomainEvent<"automation.run.cancelled", { runId: ID; reason?: string }>;

export type ScheduleTriggeredEvent = DomainEvent<"automation.schedule.triggered", { scheduleId: ID; runId: ID }>;
export type ScheduleToggledEvent = DomainEvent<"automation.schedule.toggled", { scheduleId: ID; enabled: boolean }>;

export type EnvironmentHealthChangedEvent = DomainEvent<
  "automation.environment.healthChanged",
  { environmentId: ID; status: "healthy" | "degraded" | "offline" }
>;

export type ArtifactCreatedEvent = DomainEvent<"automation.artifact.created", { artifactId: ID; runId: ID }>;

export type AiGenerationCompletedEvent = DomainEvent<
  "automation.ai.generationCompleted",
  { generationId: ID; caseCount: number }
>;
export type AiSuggestionCreatedEvent = DomainEvent<"automation.ai.suggestionCreated", { suggestionId: ID }>;

export type AutomationReportGeneratedEvent = DomainEvent<"automation.report.generated", { reportId: ID }>;

export type AutomationEvent =
  | SuiteCreatedEvent
  | SuiteUpdatedEvent
  | SuiteDeletedEvent
  | CaseCreatedEvent
  | CaseUpdatedEvent
  | CaseDeletedEvent
  | RunQueuedEvent
  | RunStateChangedEvent
  | RunCompletedEvent
  | RunCancelledEvent
  | ScheduleTriggeredEvent
  | ScheduleToggledEvent
  | EnvironmentHealthChangedEvent
  | ArtifactCreatedEvent
  | AiGenerationCompletedEvent
  | AiSuggestionCreatedEvent
  | AutomationReportGeneratedEvent;
