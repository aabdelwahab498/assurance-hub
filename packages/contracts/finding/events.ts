/** Finding module — domain events. */
import type { DomainEvent, ID, IssueStatus, Severity } from "../common";
import type { FindingSource, TriageDecision } from "./enums";

export type FindingDetectedEvent = DomainEvent<
  "finding.detected",
  { findingId: ID; source: FindingSource; severity: Severity }
>;
export type FindingTriagedEvent = DomainEvent<
  "finding.triaged",
  { findingId: ID; decision: TriageDecision }
>;
export type FindingSuppressedEvent = DomainEvent<"finding.suppressed", { findingId: ID; suppressionId: ID }>;
export type FindingAssignedEvent = DomainEvent<"finding.assigned", { findingId: ID; ownerId: ID }>;
export type FindingStatusChangedEvent = DomainEvent<
  "finding.statusChanged",
  { findingId: ID; from: IssueStatus; to: IssueStatus }
>;
export type FindingsMergedEvent = DomainEvent<
  "finding.merged",
  { primaryFindingId: ID; duplicateIds: ID[] }
>;
export type FindingResolvedEvent = DomainEvent<"finding.resolved", { findingId: ID }>;
export type FindingVerifiedEvent = DomainEvent<
  "finding.verified",
  { findingId: ID; reverifyScanId: ID; outcome: "passed" | "failed" | "needs-review" }
>;

export type FindingEvent =
  | FindingDetectedEvent
  | FindingTriagedEvent
  | FindingSuppressedEvent
  | FindingAssignedEvent
  | FindingStatusChangedEvent
  | FindingsMergedEvent
  | FindingResolvedEvent
  | FindingVerifiedEvent;
