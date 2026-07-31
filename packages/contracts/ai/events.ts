import type { ApprovalStatus, DomainEvent, ID, RiskLevel } from "../common";
import type { InvestigationStatus } from "./enums";
export type InvestigationCreatedEvent = DomainEvent<"ai.investigation.created", { investigationId: ID; findingId: ID }>;
export type InvestigationStatusChangedEvent = DomainEvent<"ai.investigation.statusChanged", { investigationId: ID; from: InvestigationStatus; to: InvestigationStatus }>;
export type RecommendationApprovedEvent = DomainEvent<"ai.recommendation.approved", { recommendationId: ID; status: ApprovalStatus }>;
export type RemediationPlanApprovedEvent = DomainEvent<"ai.remediationPlan.approved", { planId: ID; status: ApprovalStatus }>;
export type RiskScoreUpdatedEvent = DomainEvent<"ai.risk.scoreUpdated", { investigationId: ID; risk: RiskLevel }>;
export type AiEvent = InvestigationCreatedEvent | InvestigationStatusChangedEvent | RecommendationApprovedEvent | RemediationPlanApprovedEvent | RiskScoreUpdatedEvent;
