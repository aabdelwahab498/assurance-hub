/** Quality module — DTOs. */
import type { ExportFormat, ID, QueryParams } from "../common";
import type { QualityIssueStatus } from "./enums";
import type { QualityGateRule } from "./models";

export interface UpdateQualityIssueStatusRequest {
  ids: ID[];
  status: QualityIssueStatus;
}

export interface AssignQualityIssueRequest {
  ids: ID[];
  assignee: string;
}

export interface ExportQualityIssuesRequest {
  params: QueryParams;
  format: ExportFormat;
}

export interface UpdateQualityGateRuleRequest {
  id: ID;
  patch: Partial<QualityGateRule>;
}
