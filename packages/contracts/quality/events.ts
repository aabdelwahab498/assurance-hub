/** Quality module — domain events. */
import type { DomainEvent, ID, Severity } from "../common";
import type { QualityIssueStatus } from "./enums";

export type QualityIssueDetectedEvent = DomainEvent<
  "quality.issue.detected",
  { issueId: ID; severity: Severity; project: string }
>;
export type QualityIssueStatusChangedEvent = DomainEvent<
  "quality.issue.statusChanged",
  { issueId: ID; from: QualityIssueStatus; to: QualityIssueStatus }
>;
export type QualityGateBreachedEvent = DomainEvent<
  "quality.gate.breached",
  { ruleId: ID; metric: string; value: number; threshold: number }
>;

export type QualityEvent = QualityIssueDetectedEvent | QualityIssueStatusChangedEvent | QualityGateBreachedEvent;
