/** Remediation module — domain events. */
import type { DomainEvent, ID } from "../common";
import type { FixStatus, VerificationOutcome } from "./enums";

export type FixProposalGeneratedEvent = DomainEvent<
  "remediation.fixProposal.generated",
  { findingId: ID; proposalId: ID }
>;
export type FixOptionSelectedEvent = DomainEvent<
  "remediation.fixOption.selected",
  { findingId: ID; optionId: ID }
>;
export type FixDecidedEvent = DomainEvent<
  "remediation.fix.decided",
  { findingId: ID; status: FixStatus }
>;
export type PatchBundleBuiltEvent = DomainEvent<
  "remediation.patchBundle.built",
  { findingId: ID; proposalId: ID }
>;
export type VerificationCompletedEvent = DomainEvent<
  "remediation.verification.completed",
  { findingId: ID; runId: ID; outcome: VerificationOutcome }
>;
export type RegressionAnalyzedEvent = DomainEvent<"remediation.regression.analyzed", { findingId: ID }>;
export type RemediationReportGeneratedEvent = DomainEvent<
  "remediation.report.generated",
  { reportId: ID }
>;

export type RemediationEvent =
  | FixProposalGeneratedEvent
  | FixOptionSelectedEvent
  | FixDecidedEvent
  | PatchBundleBuiltEvent
  | VerificationCompletedEvent
  | RegressionAnalyzedEvent
  | RemediationReportGeneratedEvent;
