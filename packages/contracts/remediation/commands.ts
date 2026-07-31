/** Remediation module — write-side commands. */
import type { Command, ExportFormat, ID } from "../common";
import type { FixDecision, RemediationReportKind, VerificationOutcome } from "./enums";

export type GenerateFixProposalCommand = Command<"remediation.fix.generate", { findingId: ID }>;
export type SelectFixOptionCommand = Command<
  "remediation.fix.selectOption",
  { findingId: ID; optionId: ID }
>;
export type DecideFixCommand = Command<
  "remediation.fix.decide",
  { findingId: ID; decision: FixDecision }
>;
export type BuildPatchBundleCommand = Command<
  "remediation.patch.build",
  { findingId: ID; optionId?: ID }
>;
export type RerunVerificationCommand = Command<"remediation.verification.rerun", { findingId: ID }>;
export type SetVerificationOutcomeCommand = Command<
  "remediation.verification.setOutcome",
  { runId: ID; outcome: VerificationOutcome }
>;
export type RateLearningEntryCommand = Command<
  "remediation.learning.rate",
  { id: ID; usefulness: number }
>;
export type GenerateRemediationReportCommand = Command<
  "remediation.report.generate",
  { kind: RemediationReportKind; format: ExportFormat }
>;
export type UpdateRemediationSettingsCommand = Command<
  "remediation.settings.update",
  { patch: Record<string, unknown> }
>;

export type RemediationCommand =
  | GenerateFixProposalCommand
  | SelectFixOptionCommand
  | DecideFixCommand
  | BuildPatchBundleCommand
  | RerunVerificationCommand
  | SetVerificationOutcomeCommand
  | RateLearningEntryCommand
  | GenerateRemediationReportCommand
  | UpdateRemediationSettingsCommand;
