/** Security module — write-side commands. */
import type { Command, ID, IssueStatus, ApprovalStatus, ExportFormat, QueryParams, ReportLanguage } from "../common";
import type { CreateScanRequest, CreateSecurityExceptionRequest, ReverifyFindingRequest } from "./dtos";

export type CreateScanCommand = Command<"security.scan.create", CreateScanRequest>;
export type ReverifyFindingCommand = Command<"security.scan.reverify", ReverifyFindingRequest>;

export type CancelScanCommand = Command<"security.scan.cancel", { id: ID }>;

export type BulkUpdateVulnerabilityStatusCommand = Command<
  "security.vulnerability.bulkUpdateStatus",
  { ids: ID[]; status: IssueStatus }
>;

export type AssignVulnerabilitiesCommand = Command<
  "security.vulnerability.assign",
  { ids: ID[]; assignee: string }
>;

export type ToggleRemediationChecklistItemCommand = Command<
  "security.remediation.toggleChecklistItem",
  { taskId: ID; itemId: ID; done: boolean }
>;

export type UpdateRemediationStatusCommand = Command<
  "security.remediation.updateStatus",
  { taskId: ID; status: IssueStatus }
>;

export type CreateSecurityExceptionCommand = Command<
  "security.exception.create",
  CreateSecurityExceptionRequest
>;

export type DecideSecurityExceptionCommand = Command<
  "security.exception.decide",
  { id: ID; status: ApprovalStatus; note?: string }
>;

export type TogglePolicyCommand = Command<"security.policy.toggle", { id: ID; enabled: boolean }>;

export type GenerateSecurityReportCommand = Command<
  "security.report.generate",
  { kind: string; format: ExportFormat; language?: ReportLanguage; scanId?: ID }
>;

export type ExportVulnerabilitiesCommand = Command<
  "security.vulnerability.export",
  { params: QueryParams; format: ExportFormat }
>;

export type SecurityCommand =
  | CreateScanCommand
  | ReverifyFindingCommand
  | CancelScanCommand
  | BulkUpdateVulnerabilityStatusCommand
  | AssignVulnerabilitiesCommand
  | ToggleRemediationChecklistItemCommand
  | UpdateRemediationStatusCommand
  | CreateSecurityExceptionCommand
  | DecideSecurityExceptionCommand
  | TogglePolicyCommand
  | GenerateSecurityReportCommand
  | ExportVulnerabilitiesCommand;
