/** Release Readiness Center — domain models. */
import type { ApprovalStatus, EnvironmentType, ExportFormat, ID, ISODateString, MetricCardModel, RiskLevel, Severity } from "../common";
import type { ApplicationType, CheckCategory, CheckStatus, GateStatus, PipelineStageStatus, ReleaseDimension, ReleaseKind, ReleaseStatus } from "./enums";

export interface ReleaseAssessment {
  id: ID;
  name: string;
  description?: string;
  projectId: ID;
  projectName: string;
  version: string;
  environment: EnvironmentType;
  applicationType: ApplicationType;
  repository: string;
  repositoryUrl: string;
  branch: string;
  productionUrl: string;
  deploymentTarget: string;
  status: ReleaseStatus;
  readinessScore: number;
  aiConfidence: number;
  blockingIssues: number;
  openFindings: number;
  owner: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  targetDate: ISODateString;
}

export interface AssessmentDraft {
  name: string;
  description?: string;
  projectId: ID;
  environment: EnvironmentType;
  applicationType: ApplicationType;
  repositoryUrl: string;
  branch: string;
  productionUrl: string;
  deploymentTarget: string;
  version: string;
}

export interface DimensionScore {
  dimension: ReleaseDimension;
  label: string;
  score: number;
  weight: number;
  threshold: number;
  delta: number;
  passing: boolean;
  contribution: number;
}

export interface ReadinessScore {
  assessmentId: ID;
  overall: number;
  threshold: number;
  verdict: "ready" | "conditional" | "not-ready";
  dimensions: DimensionScore[];
  computedAt: ISODateString;
}

export interface QualityGate {
  id: ID;
  assessmentId: ID;
  name: string;
  dimension: ReleaseDimension;
  status: GateStatus;
  weight: number;
  threshold: number;
  score: number;
  blocking: boolean;
  recommendation: string;
  requiredAction: string;
  overridePolicy: string;
  overriddenBy?: string;
  updatedAt: ISODateString;
}

export interface PipelineStage {
  id: ID;
  assessmentId: ID;
  order: number;
  label: string;
  description: string;
  status: PipelineStageStatus;
  checksPassed: number;
  checksTotal: number;
  durationMs?: number;
  startedAt?: ISODateString;
  completedAt?: ISODateString;
  owner: string;
}

export interface ApprovalRecord {
  id: ID;
  assessmentId: ID;
  role: string;
  approver: string;
  status: ApprovalStatus;
  order: number;
  required: boolean;
  comment?: string;
  decidedAt?: ISODateString;
  signature?: string;
}

export interface ReleaseComment {
  id: ID;
  assessmentId: ID;
  author: string;
  role: string;
  body: string;
  createdAt: ISODateString;
}

export interface ReleaseEvidence {
  id: ID;
  assessmentId: ID;
  title: string;
  kind: "screenshot" | "log" | "report" | "trace" | "scan" | "video" | "attestation";
  dimension: ReleaseDimension;
  sizeBytes: number;
  hash: string;
  capturedAt: ISODateString;
  capturedBy: string;
  reference: string;
}

export interface CriteriaCheck {
  id: ID;
  assessmentId: ID;
  category: CheckCategory;
  group: string;
  label: string;
  description: string;
  status: CheckStatus;
  severity: Severity;
  score: number;
  standard?: string;
  recommendation: string;
  owner: string;
  evidenceId?: ID;
  updatedAt: ISODateString;
}

export interface CategorySummary {
  category: CheckCategory;
  score: number;
  passed: number;
  warned: number;
  failed: number;
  total: number;
  groups: { group: string; score: number; passed: number; total: number }[];
}

export interface WebVital {
  id: ID;
  label: string;
  metric: "LCP" | "CLS" | "INP" | "TTFB" | "FCP" | "TBT";
  value: number;
  unit: "ms" | "score" | "s";
  budget: number;
  status: CheckStatus;
  page: string;
}

export interface ComplianceFrameworkStatus {
  id: ID;
  name: string;
  version: string;
  controlsTotal: number;
  controlsPassed: number;
  controlsFailed: number;
  score: number;
  status: CheckStatus;
  lastAssessedAt: ISODateString;
}

export interface RiskEntry {
  id: ID;
  assessmentId: ID;
  title: string;
  dimension: ReleaseDimension;
  likelihood: 1 | 2 | 3 | 4 | 5;
  businessImpact: 1 | 2 | 3 | 4 | 5;
  technicalImpact: 1 | 2 | 3 | 4 | 5;
  operationalImpact: 1 | 2 | 3 | 4 | 5;
  complianceImpact: 1 | 2 | 3 | 4 | 5;
  overall: RiskLevel;
  mitigation: string;
  owner: string;
}

export interface RiskHeatmapCell {
  likelihood: number;
  impact: number;
  count: number;
  level: RiskLevel;
}

export interface DeploymentChecklistItem {
  id: ID;
  assessmentId: ID;
  category: string;
  label: string;
  description: string;
  status: CheckStatus;
  required: boolean;
  owner: string;
  updatedAt: ISODateString;
}

export interface BlockingIssue {
  id: ID;
  assessmentId: ID;
  title: string;
  dimension: ReleaseDimension;
  severity: Severity;
  gateId?: ID;
  owner: string;
  detectedAt: ISODateString;
}

export interface ReleaseCertificate {
  id: ID;
  assessmentId: ID;
  certificateNumber: string;
  projectName: string;
  version: string;
  environment: EnvironmentType;
  releaseDate: ISODateString;
  issuedBy: string;
  overallScore: number;
  scores: DimensionScore[];
  complianceStatus: ComplianceFrameworkStatus[];
  approvals: ApprovalRecord[];
  signaturePlaceholder: string;
  qrPayload: string;
  validUntil: ISODateString;
}

export interface ReleaseHistoryEntry {
  id: ID;
  projectName: string;
  version: string;
  kind: ReleaseKind;
  status: ReleaseStatus;
  releasedAt: ISODateString;
  readinessScore: number;
  incidents: number;
  changes: number;
  certificateId?: ID;
  notes: string;
}

export interface VersionComparison {
  base: ReleaseHistoryEntry;
  target: ReleaseHistoryEntry;
  dimensions: { dimension: ReleaseDimension; base: number; target: number; delta: number }[];
}

export interface ReleaseReportDefinition {
  id: ID;
  name: string;
  audience: "executive" | "developer" | "qa" | "security" | "compliance" | "client";
  description: string;
  sections: string[];
  formats: ExportFormat[];
  lastGeneratedAt?: ISODateString;
}

export interface ReleasePolicy {
  id: ID;
  name: string;
  category: "release" | "approval" | "gate" | "threshold" | "notification" | "certificate";
  description: string;
  value: string;
  enabled: boolean;
  updatedAt: ISODateString;
}

export interface ReleaseDashboardOverview {
  metrics: MetricCardModel[];
  readinessTrend: { date: string; readiness: number; risk: number }[];
  historicalReleases: { date: string; released: number; blocked: number; rolledBack: number }[];
  riskDistribution: { level: RiskLevel; count: number }[];
  gateTrend: { date: string; passed: number; failed: number; overridden: number }[];
  activeAssessment: ReleaseAssessment;
  blockingIssues: BlockingIssue[];
}
