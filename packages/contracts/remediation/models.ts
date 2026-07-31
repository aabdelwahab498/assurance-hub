/** Remediation module — full fix lifecycle: root cause, patch, diff, impact, risk, verification, regression, roadmap. */
import type { ApprovalStatus, ID, ISODateString, RiskLevel } from "../common";
import type {
  ExplanationAudience,
  FixStatus,
  RemediationHistoryOutcome,
  RemediationReportKind,
  VerificationOutcome,
  VerificationStepStatus,
} from "./enums";

/* --------------------------------------------------------------- roadmap */

export interface RoadmapPhase {
  id: ID;
  order: number;
  title: string;
  rationale: string;
  findingIds: ID[];
  findingCount: number;
  estimatedHours: number;
  blockedBy?: string;
}

/* ------------------------------------------------------------- root cause */

export interface RootCauseNode {
  id: ID;
  label: string;
  detail: string;
  kind: "symptom" | "cause" | "root" | "factor";
  confidence: number;
  children: RootCauseNode[];
}

export interface RootCauseAnalysis {
  findingId: ID;
  why: string;
  how: string;
  contributingFactors: string[];
  dependencies: string[];
  risk: RiskLevel;
  businessImpact: string;
  technicalImpact: string;
  estimatedCostUsd: number;
  confidence: number;
  tree: RootCauseNode;
}

/* --------------------------------------------------------- ai explanation */

export interface AiExplanation {
  findingId: ID;
  audience: ExplanationAudience;
  headline: string;
  what: string;
  why: string;
  where: string;
  howDangerous: string;
  whoIsAffected: string;
  howToFix: string;
  whyThisFix: string;
  alternatives: string[];
  readingTimeMinutes: number;
  generatedAt: ISODateString;
}

/* -------------------------------------------------------- source explorer */

export interface SourceNode {
  id: ID;
  name: string;
  kind: "repository" | "folder" | "file" | "class" | "method" | "component" | "function";
  path: string;
  line?: number;
  language?: string;
  affected?: boolean;
  children?: SourceNode[];
}

export interface SourceFile {
  path: string;
  language: string;
  content: string;
  highlightFrom: number;
  highlightTo: number;
  repository: string;
  branch: string;
  lastCommit: string;
}

/* ------------------------------------------------------------ diff / fix */

export interface DiffLine {
  type: "added" | "removed" | "context";
  oldLine?: number;
  newLine?: number;
  text: string;
}

export interface FixDiff {
  file: string;
  language: string;
  before: string;
  after: string;
  unified: DiffLine[];
  additions: number;
  deletions: number;
}

export interface FixOption {
  id: ID;
  title: string;
  approach: string;
  pros: string[];
  cons: string[];
  risk: RiskLevel;
  estimatedMinutes: number;
  confidence: number;
  recommended: boolean;
  diff: FixDiff;
}

export interface FixProposal {
  id: ID;
  findingId: ID;
  title: string;
  summary: string;
  status: FixStatus;
  approval: ApprovalStatus;
  whySafer: string;
  changeExplanations: { file: string; change: string; reason: string }[];
  affectedComponents: string[];
  dependencies: string[];
  rollback: string;
  estimatedMinutes: number;
  regressionRisk: RiskLevel;
  options: FixOption[];
  selectedOptionId: ID;
  updatedAt: ISODateString;
}

export interface PatchBundle {
  findingId: ID;
  proposalId: ID;
  patch: string;
  commitMessage: string;
  branchName: string;
  pullRequestTitle: string;
  pullRequestBody: string;
  releaseNote: string;
  reviewers: string[];
}

/* ----------------------------------------------- verification / regression */

export interface VerificationStep {
  id: ID;
  label: string;
  status: VerificationStepStatus;
  detail?: string;
  at?: ISODateString;
  durationMs?: number;
}

export interface VerificationRun {
  id: ID;
  findingId: ID;
  outcome: VerificationOutcome;
  startedAt: ISODateString;
  finishedAt?: ISODateString;
  triggeredBy: string;
  steps: VerificationStep[];
  before: { label: string; value: string }[];
  after: { label: string; value: string }[];
}

export interface RegressionAnalysis {
  findingId: ID;
  sideEffects: { area: string; likelihood: RiskLevel; detail: string }[];
  affectedModules: string[];
  requiredRetesting: string[];
  suggestedTestCases: { id: ID; title: string; type: string; automated: boolean }[];
  automationCoverage: number;
  lastRunOutcome?: VerificationOutcome;
}

/* --------------------------------------------------------- risk / impact */

export interface RiskAnalysis {
  findingId: ID;
  business: number;
  technical: number;
  security: number;
  performance: number;
  seo: number;
  accessibility: number;
  compliance: number;
  overall: number;
  level: RiskLevel;
  narrative: string;
}

export interface DependencyEdge {
  from: string;
  to: string;
  kind: "imports" | "calls" | "renders" | "queries";
}

export interface ImpactAnalysis {
  findingId: ID;
  filesAffected: number;
  componentsAffected: string[];
  usersImpacted: number;
  performanceImpact: string;
  releaseImpact: string;
  graph: { nodes: { id: string; label: string; kind: string }[]; edges: DependencyEdge[] };
}

/* -------------------------------------------------------- learning center */

export interface LearningEntry {
  id: ID;
  title: string;
  kind: "fixed-issue" | "lesson" | "best-practice" | "knowledge" | "ai-recommendation";
  category: string;
  summary: string;
  body: string;
  tags: string[];
  author: string;
  createdAt: ISODateString;
  usefulness: number;
  relatedFindingId?: ID;
}

/* ---------------------------------------------------- history / reporting */

export interface RemediationHistoryEntry {
  id: ID;
  findingId: ID;
  findingTitle: string;
  action: string;
  actor: string;
  at: ISODateString;
  outcome: RemediationHistoryOutcome;
  note?: string;
}

export interface RemediationReport {
  id: ID;
  kind: RemediationReportKind;
  title: string;
  description: string;
  generatedAt: ISODateString;
  generatedBy: string;
  sizeKb: number;
  sections: string[];
}

/* ---------------------------------------------------------------- settings */

export interface RemediationSettings {
  aiPolicies: {
    autoGenerateFixes: boolean;
    autoExplain: boolean;
    minConfidenceToSuggest: number;
    model: string;
    allowAutoFixCategories: string[];
  };
  remediationPolicies: {
    requireVerification: boolean;
    requireRegressionCheck: boolean;
    slaHoursCritical: number;
    slaHoursHigh: number;
    defaultOwner: string;
  };
  riskThresholds: { block: number; review: number; warn: number };
  approvalRules: { minApprovers: number; securityApprovalRequired: boolean; approverRoles: string[] };
  reviewPolicies: { reviewWindowHours: number; allowSelfApproval: boolean; escalateAfterHours: number };
}

/* -------------------------------------------------------------- dashboard */

export interface RemediationOverview {
  issuesByCategory: { name: string; value: number }[];
  issuesBySeverity: { name: string; value: number }[];
  verificationStatus: { name: string; value: number }[];
  riskDistribution: { name: string; value: number }[];
}

export interface RelatedFindingsGroup {
  findingId: ID;
  duplicateIds: ID[];
  connectedIds: ID[];
  rootCauseGroup: { id: ID; label: string; findingIds: ID[] };
  repeated: { pattern: string; count: number; lastSeen: ISODateString }[];
  historical: { id: ID; title: string; resolvedAt: ISODateString; resolution: string }[];
}
