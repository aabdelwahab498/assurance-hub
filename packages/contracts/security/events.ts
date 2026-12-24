/** Security module — domain events. */
import type { DomainEvent, ID, IssueStatus, ApprovalStatus, Severity } from "../common";
import type { SecurityDomain } from "./enums";

export type ScanStartedEvent = DomainEvent<"security.scan.started", { scanId: ID; profile: string }>;
export type ScanCompletedEvent = DomainEvent<
  "security.scan.completed",
  { scanId: ID; findings: Record<Severity, number> }
>;
export type ScanFailedEvent = DomainEvent<"security.scan.failed", { scanId: ID; reason: string }>;
export type VulnerabilityDetectedEvent = DomainEvent<
  "security.vulnerability.detected",
  { vulnerabilityId: ID; domain: SecurityDomain; severity: Severity }
>;
export type VulnerabilityStatusChangedEvent = DomainEvent<
  "security.vulnerability.statusChanged",
  { vulnerabilityId: ID; from: IssueStatus; to: IssueStatus }
>;
export type SecurityExceptionRequestedEvent = DomainEvent<
  "security.exception.requested",
  { exceptionId: ID; findingId: ID }
>;
export type SecurityExceptionDecidedEvent = DomainEvent<
  "security.exception.decided",
  { exceptionId: ID; status: ApprovalStatus }
>;
export type SecurityPolicyViolatedEvent = DomainEvent<
  "security.policy.violated",
  { policyId: ID; findingId: ID; severity: Severity }
>;
export type ScanReverifyRequestedEvent = DomainEvent<
  "security.scan.reverifyRequested",
  { scanId: ID; findingId: ID; baselineScanId?: ID }
>;
export type ScanReverifyCompletedEvent = DomainEvent<
  "security.scan.reverifyCompleted",
  { scanId: ID; findingId: ID; outcome: "passed" | "failed" | "needs-review" }
>;

export type SecurityEvent =
  | ScanStartedEvent
  | ScanCompletedEvent
  | ScanFailedEvent
  | VulnerabilityDetectedEvent
  | VulnerabilityStatusChangedEvent
  | SecurityExceptionRequestedEvent
  | SecurityExceptionDecidedEvent
  | SecurityPolicyViolatedEvent
  | ScanReverifyRequestedEvent
  | ScanReverifyCompletedEvent;
