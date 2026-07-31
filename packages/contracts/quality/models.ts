/** Code Quality module — domain models. */
import type { ID, ISODateString, Severity } from "../common";
import type { QualityIssueStatus, QualityRuleType } from "./enums";

export interface QualityIssue {
  id: ID;
  rule: string;
  ruleType: QualityRuleType;
  message: string;
  severity: Severity;
  status: QualityIssueStatus;
  file: string;
  line: number;
  project: string;
  effortMinutes: number;
  tags: string[];
  detectedAt: ISODateString;
  updatedAt: ISODateString;
  assignee?: string;
}

export interface QualityHotspot {
  id: ID;
  file: string;
  project: string;
  issues: number;
  complexity: number;
  duplicationPercent: number;
  churn: number;
  coverage: number;
  maintainabilityRating: "A" | "B" | "C" | "D" | "E";
  lastModifiedAt: ISODateString;
}

export interface QualityGateRule {
  id: ID;
  metric: string;
  label: string;
  operator: "lt" | "lte" | "gt" | "gte" | "eq";
  threshold: number;
  unit: "percent" | "count" | "score" | "rating";
  enabled: boolean;
  blocking: boolean;
}

export interface QualityRuleset {
  id: ID;
  name: string;
  description: string;
  language: string;
  rulesEnabled: number;
  rulesTotal: number;
  active: boolean;
  updatedAt: ISODateString;
}

export interface QualityTrendPoint {
  date: string;
  maintainability: number;
  coverage: number;
  duplication: number;
  complexity: number;
  techDebtHours: number;
}

export interface QualityOverview {
  trend: QualityTrendPoint[];
  issuesBySeverity: { severity: Severity; count: number }[];
  issuesByType: { type: QualityRuleType; count: number }[];
  topHotspots: QualityHotspot[];
}
