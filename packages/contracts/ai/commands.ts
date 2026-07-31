import type { ApprovalStatus, Command, ID } from "../common";
import type { InvestigationStatus, DeveloperArtifactKind, ExecutiveArtifactKind } from "./enums";
export type UpdateInvestigationStatusCommand = Command<"ai.investigation.updateStatus", { ids: ID[]; status: InvestigationStatus }>;
export type AssignInvestigationCommand = Command<"ai.investigation.assign", { ids: ID[]; assignee: string }>;
export type PinInvestigationCommand = Command<"ai.investigation.pin", { id: ID; pinned: boolean }>;
export type AddInvestigationNoteCommand = Command<"ai.investigation.addNote", { id: ID; body: string }>;
export type MarkFalsePositiveCommand = Command<"ai.finding.markFalsePositive", { ids: ID[]; value: boolean }>;
export type PromoteFindingCommand = Command<"ai.finding.promoteToInvestigation", { id: ID }>;
export type SetRecommendationApprovalCommand = Command<"ai.recommendation.setApproval", { id: ID; status: ApprovalStatus }>;
export type ToggleRecommendationVerificationCommand = Command<"ai.recommendation.toggleVerification", { id: ID; itemId: ID; done: boolean }>;
export type SetRemediationApprovalCommand = Command<"ai.remediation.setApproval", { id: ID; status: ApprovalStatus }>;
export type GenerateDeveloperArtifactCommand = Command<"ai.developerAssistant.generate", { investigationId: ID; kind: DeveloperArtifactKind }>;
export type GenerateExecutiveArtifactCommand = Command<"ai.executiveAssistant.generate", { investigationId: ID; kind: ExecutiveArtifactKind }>;
export type ToggleAiProviderCommand = Command<"ai.settings.toggleProvider", { id: ID; enabled: boolean }>;
export type UpdateAiThresholdsCommand = Command<"ai.settings.updateThresholds", { minConfidence?: number; autoApproveConfidence?: number; criticalRiskScore?: number; highRiskScore?: number }>;
export type AiCommand =
  | UpdateInvestigationStatusCommand | AssignInvestigationCommand | PinInvestigationCommand | AddInvestigationNoteCommand
  | MarkFalsePositiveCommand | PromoteFindingCommand | SetRecommendationApprovalCommand | ToggleRecommendationVerificationCommand
  | SetRemediationApprovalCommand | GenerateDeveloperArtifactCommand | GenerateExecutiveArtifactCommand | ToggleAiProviderCommand
  | UpdateAiThresholdsCommand;
