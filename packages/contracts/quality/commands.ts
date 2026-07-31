/** Quality module — write-side commands. */
import type { Command, ExportFormat, ID, QueryParams } from "../common";
import type { QualityIssueStatus } from "./enums";
import type { QualityGateRule } from "./models";

export type UpdateQualityIssueStatusCommand = Command<
  "quality.issue.updateStatus",
  { ids: ID[]; status: QualityIssueStatus }
>;
export type AssignQualityIssueCommand = Command<"quality.issue.assign", { ids: ID[]; assignee: string }>;
export type ExportQualityIssuesCommand = Command<
  "quality.issue.export",
  { params: QueryParams; format: ExportFormat }
>;
export type UpdateQualityGateRuleCommand = Command<
  "quality.gate.updateRule",
  { id: ID; patch: Partial<QualityGateRule> }
>;

export type QualityCommand =
  | UpdateQualityIssueStatusCommand
  | AssignQualityIssueCommand
  | ExportQualityIssuesCommand
  | UpdateQualityGateRuleCommand;
