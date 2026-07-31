/** Release Readiness Center — domain events. */
import type { ApprovalStatus, DomainEvent, ID } from "../common";
import type { GateStatus, PipelineStageStatus, ReleaseStatus } from "./enums";

export type AssessmentStatusChangedEvent = DomainEvent<"release.assessment.statusChanged", { assessmentId: ID; from: ReleaseStatus; to: ReleaseStatus }>;
export type GateStatusChangedEvent = DomainEvent<"release.gate.statusChanged", { gateId: ID; from: GateStatus; to: GateStatus }>;
export type PipelineStageChangedEvent = DomainEvent<"release.pipeline.stageChanged", { stageId: ID; from: PipelineStageStatus; to: PipelineStageStatus }>;
export type ApprovalDecidedEvent = DomainEvent<"release.approval.decided", { approvalId: ID; status: ApprovalStatus }>;
export type CertificateIssuedEvent = DomainEvent<"release.certificate.issued", { certificateId: ID; assessmentId: ID }>;

export type ReleaseEvent =
  | AssessmentStatusChangedEvent | GateStatusChangedEvent | PipelineStageChangedEvent
  | ApprovalDecidedEvent | CertificateIssuedEvent;
