/**
 * Code Quality module — domain models and service contracts.
 * INTERFACES ONLY. Mirrors the Release Readiness Center pattern.
 */
import type { ExportFormat, Severity } from "@/shared/enums";
import type { ID, ISODateString, MetricCardModel, Paginated, QueryParams } from "@/shared/types";

export const QualityRuleType = {
  CodeSmell: "code-smell",
  Bug: "bug",
  Vulnerability: "vulnerability",
  Duplication: "duplication",
  Complexity: "complexity",
  DeadCode: "dead-code",
} as const;
export type QualityRuleType = (typeof QualityRuleType)[keyof typeof QualityRuleType];

export const QualityIssueStatus = {
  Open: "open",
  Confirmed: "confirmed",
  InProgress: "in-progress",
  Resolved: "resolved",
  WontFix: "wont-fix",
  FalsePositive: "false-positive",
} as const;
export type QualityIssueStatus = (typeof QualityIssueStatus)[keyof typeof QualityIssueStatus];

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
  metrics: MetricCardModel[];
  trend: QualityTrendPoint[];
  issuesBySeverity: { severity: Severity; count: number }[];
  issuesByType: { type: QualityRuleType; count: number }[];
  topHotspots: QualityHotspot[];
}

export interface QualityDashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<QualityOverview>;
}

export interface QualityIssueService {
  list(params?: QueryParams): Promise<Paginated<QualityIssue>>;
  facets(): Promise<{ severities: { value: string; count: number }[]; statuses: { value: string; count: number }[] }>;
  updateStatus(ids: ID[], status: QualityIssueStatus): Promise<void>;
  assign(ids: ID[], assignee: string): Promise<void>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface QualityHotspotService {
  list(params?: QueryParams): Promise<Paginated<QualityHotspot>>;
}

export interface QualityGateService {
  rules(): Promise<QualityGateRule[]>;
  updateRule(id: ID, patch: Partial<QualityGateRule>): Promise<QualityGateRule>;
  rulesets(): Promise<QualityRuleset[]>;
}

declare module "@/shared/services/contracts" {
  interface SharedServiceMap {
    qualityDashboardService: QualityDashboardService;
    qualityIssueService: QualityIssueService;
    qualityHotspotService: QualityHotspotService;
    codeQualityGateService: QualityGateService;
  }
}
