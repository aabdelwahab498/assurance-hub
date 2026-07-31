/** Security module — DTOs for API request/response payloads. */
import type { ApprovalStatus, ExportFormat, ID, IssueStatus, QueryParams } from "../common";
import type { ScanProfileKind, SecurityDomain } from "./enums";
import type { SecurityException, SecurityReportDefinition } from "./models";

export interface CreateScanRequest {
  name: string;
  profile: ScanProfileKind;
  domains: SecurityDomain[];
  targetIds: ID[];
  schedule?: string;
}

export interface CreateSecurityExceptionRequest
  extends Omit<SecurityException, "id" | "createdAt" | "updatedAt" | "auditTrail" | "status"> {}

export interface DecideExceptionRequest {
  status: ApprovalStatus;
  note?: string;
}

export interface GenerateSecurityReportRequest {
  kind: SecurityReportDefinition["kind"];
  format: ExportFormat;
}

export interface VulnerabilityExportRequest {
  params: QueryParams;
  format: ExportFormat;
}

export interface BulkUpdateVulnerabilityStatusRequest {
  ids: ID[];
  status: IssueStatus;
}

export interface AssignVulnerabilitiesRequest {
  ids: ID[];
  assignee: string;
}
