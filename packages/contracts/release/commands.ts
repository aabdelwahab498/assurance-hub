/** Release Readiness Center — commands. */
import type { ApprovalStatus, Command, ExportFormat, ID } from "../common";
import type { AssessmentDraft } from "./models";
import type { CheckStatus, ReleaseDimension, ReleasePolicy } from "./enums";
import type { ReleasePolicy as ReleasePolicyModel } from "./models";

export type CreateAssessmentCommand = Command<"release.assessment.create", { draft: AssessmentDraft }>;
export type UpdateAssessmentCommand = Command<"release.assessment.update", { id: ID; patch: Partial<AssessmentDraft> }>;
export type ArchiveAssessmentsCommand = Command<"release.assessment.archive", { ids: ID[] }>;
export type SimulateReadinessCommand = Command<"release.readiness.simulate", { assessmentId: ID; overrides: Partial<Record<ReleaseDimension, number>> }>;
export type OverrideGateCommand = Command<"release.gate.override", { id: ID; justification: string }>;
export type RevalidateGatesCommand = Command<"release.gate.revalidate", { ids: ID[] }>;
export type UpdateGateThresholdCommand = Command<"release.gate.updateThreshold", { id: ID; threshold: number }>;
export type RunPipelineCommand = Command<"release.pipeline.run", { assessmentId: ID }>;
export type CancelPipelineCommand = Command<"release.pipeline.cancel", { assessmentId: ID }>;
export type DecideApprovalCommand = Command<"release.approval.decide", { id: ID; decision: ApprovalStatus; comment?: string }>;
export type SignApprovalCommand = Command<"release.approval.sign", { id: ID; signature: string }>;
export type AddReleaseCommentCommand = Command<"release.comment.add", { assessmentId: ID; body: string }>;
export type UpdateCriteriaStatusCommand = Command<"release.criteria.updateStatus", { ids: ID[]; status: CheckStatus }>;
export type AcceptRiskCommand = Command<"release.risk.accept", { ids: ID[]; justification: string }>;
export type ToggleChecklistItemCommand = Command<"release.checklist.toggle", { id: ID; status: CheckStatus }>;
export type IssueCertificateCommand = Command<"release.certificate.issue", { assessmentId: ID }>;
export type RevokeCertificateCommand = Command<"release.certificate.revoke", { id: ID; reason: string }>;
export type ScheduleReleaseReportCommand = Command<"release.report.schedule", { definitionId: ID; cron: string }>;
export type UpdateReleasePolicyCommand = Command<"release.policy.update", { id: ID; patch: Partial<ReleasePolicyModel> }>;

export type ReleaseCommand =
  | CreateAssessmentCommand | UpdateAssessmentCommand | ArchiveAssessmentsCommand | SimulateReadinessCommand
  | OverrideGateCommand | RevalidateGatesCommand | UpdateGateThresholdCommand | RunPipelineCommand
  | CancelPipelineCommand | DecideApprovalCommand | SignApprovalCommand | AddReleaseCommentCommand
  | UpdateCriteriaStatusCommand | AcceptRiskCommand | ToggleChecklistItemCommand | IssueCertificateCommand
  | RevokeCertificateCommand | ScheduleReleaseReportCommand | UpdateReleasePolicyCommand;
