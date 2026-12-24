/** Security module — DTOs for API request/response payloads. */
import type { ApprovalStatus, ExportFormat, ID, IssueStatus, QueryParams, ReportLanguage } from "../common";
import type { AssetType, ScanProfileKind, SecurityDomain, VulnRevealerMode } from "./enums";
import type { ScanAuthorizationScope, SecurityException, SecurityReportDefinition } from "./models";

export interface SecurityScanTargetInput {
  label: string;
  type: AssetType;
  identifier: string;
}

export interface CreateScanRequest {
  name: string;
  profile: ScanProfileKind;
  domains: SecurityDomain[];
  targetIds: ID[];
  schedule?: string;
  engine?: string;
  executionMode?: VulnRevealerMode;
  isolationMode?: "restricted-subprocess" | "docker-sandbox";
  targetInputs?: SecurityScanTargetInput[];
  reportLanguage?: ReportLanguage;
  authorization?: ScanAuthorizationScope;
}

export interface ReverifyFindingRequest {
  findingId: ID;
  baselineScanId?: ID;
  targetIdentifier?: string;
  authorization: ScanAuthorizationScope;
  reportLanguage?: ReportLanguage;
  notes?: string;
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
  language?: ReportLanguage;
  scanId?: ID;
  title?: string;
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
