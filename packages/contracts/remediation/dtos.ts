/** Remediation module — DTOs for API request/response payloads. */
import type { ExportFormat, ID } from "../common";
import type { FixDecision, RemediationReportKind } from "./enums";

export interface GenerateFixProposalRequest {
  findingId: ID;
}

export interface SelectFixOptionRequest {
  findingId: ID;
  optionId: ID;
}

export interface DecideFixRequest {
  findingId: ID;
  decision: FixDecision;
}

export interface BuildPatchBundleRequest {
  findingId: ID;
  optionId?: ID;
}

export interface RerunVerificationRequest {
  findingId: ID;
}

export interface SetVerificationOutcomeRequest {
  runId: ID;
  outcome: string;
}

export interface RateLearningEntryRequest {
  id: ID;
  usefulness: number;
}

export interface GenerateRemediationReportRequest {
  kind: RemediationReportKind;
  format: ExportFormat;
}
