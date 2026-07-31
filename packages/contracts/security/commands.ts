/** Security module — write-side commands. */
import type { Command, ID, IssueStatus, ApprovalStatus, ExportFormat, QueryParams } from "../common";
import type { ScanProfileKind, SecurityDomain } from "./enums";
import type { CreateSecurityExceptionRequest } from "./dtos";

export type CreateScanCommand = Command<
  "security.scan.create",
  { name: string; profile: ScanProfileKind; domains: SecurityDomain[]; targetIds: ID[]; schedule?: string }
>;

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
  { kind: string; format: ExportFormat }
>;

export type ExportVulnerabilitiesCommand = Command<
  "security.vulnerability.export",
  { params: QueryParams; format: ExportFormat }
>;

export type SecurityCommand =
  | CreateScanCommand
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
