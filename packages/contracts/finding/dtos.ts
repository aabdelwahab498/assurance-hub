/** Finding module — DTOs for API request/response payloads. */
import type { ExportFormat, ID, IssueStatus, QueryParams } from "../common";
import type { SuppressionScope, TriageDecision } from "./enums";
import type { SavedFindingView } from "./models";

export interface TriageFindingRequest {
  findingId: ID;
  decision: TriageDecision;
  reason?: string;
  duplicateOfId?: ID;
}

export interface SuppressFindingRequest {
  findingId: ID;
  scope: SuppressionScope;
  reason: string;
  expiresAt?: string;
}

export interface AssignFindingsRequest {
  ids: ID[];
  ownerId: ID;
}

export interface BulkUpdateFindingStatusRequest {
  ids: ID[];
  status: IssueStatus;
}

export interface FindingExportRequest {
  params: QueryParams;
  format: ExportFormat;
}

export interface SaveFindingViewRequest extends Omit<SavedFindingView, "id"> {
  params: QueryParams;
}

export interface IngestFindingRequest {
  scanId: ID;
  engine: string;
  fingerprint: string;
  title: string;
  description: string;
  category: string;
  domain: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  ruleId: string;
  cwe?: string;
  owasp?: string;
  cvssScore?: number;
  confidence: "high" | "medium" | "low";
  location: string;
  file?: string;
  line?: number;
  url?: string;
  evidenceSummary: string;
  remediationSteps: string;
  counterevidence?: string;
  redacted?: boolean;
}
