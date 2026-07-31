/**
 * AI Remediation Center — domain models and service contracts.
 *
 * INTERFACES ONLY. No implementation, no transport, no business logic.
 * Models compose the Volume 2.5 shared primitives so an ASP.NET Core API can
 * satisfy them verbatim. Analyzer-specific modules (React, ASP.NET, Flutter,
 * Python, Docker/K8s) plug in through `SourceModule` + `AnalyzerId` without
 * requiring any frontend refactor.
 */
import type {
  ApprovalStatus,
  ExportFormat,
  IssueStatus,
  Priority,
  RiskLevel,
  Severity,
} from "@/shared/enums";
import type {
  ID,
  ISODateString,
  MetricCardModel,
  Paginated,
  QueryParams,
  TimeSeriesPoint,
} from "@/shared/types";

/* ------------------------------------------------------------------ enums */

/** Every module that can feed a finding into the remediation hub. */
export const SourceModule = {
  Automation: "automation",
  Security: "security",
  Seo: "seo",
  Performance: "performance",
  Accessibility: "accessibility",
  Business: "business",
  CodeQuality: "code-quality",
  AiSecurity: "ai-security",
  BackendAnalysis: "backend-analysis",
} as const;
export type SourceModule = (typeof SourceModule)[keyof typeof SourceModule];

/** Forward-compat: analyzers that will emit findings in later volumes. */
export const AnalyzerId = {
  React: "react-analyzer",
  AspNetCore: "aspnet-analyzer",
  Flutter: "flutter-analyzer",
  Python: "python-analyzer",
  Container: "container-analyzer",
  Platform: "platform",
} as const;
export type AnalyzerId = (typeof AnalyzerId)[keyof typeof AnalyzerId];

export const FixStatus = {
  Draft: "draft",
  Proposed: "proposed",
  InReview: "in-review",
  Accepted: "accepted",
  Rejected: "rejected",
  Applied: "applied",
} as const;
export type FixStatus = (typeof FixStatus)[keyof typeof FixStatus];

export const VerificationOutcome = {
  Passed: "passed",
  Failed: "failed",
  NeedsReview: "needs-review",
  Running: "running",
} as const;
export type VerificationOutcome = (typeof VerificationOutcome)[keyof typeof VerificationOutcome];

export const ExplanationAudience = {
  Developer: "developer",
  Qa: "qa-engineer",
  Security: "security-engineer",
  TechLead: "tech-lead",
  Product: "product-owner",
  Client: "client-summary",
} as const;
export type ExplanationAudience = (typeof ExplanationAudience)[keyof typeof ExplanationAudience];

export const RemediationReportKind = {
  Developer: "developer",
  Security: "security",
  Executive: "executive",
  RootCause: "root-cause",
  TechnicalDebt: "technical-debt",
  FixProgress: "fix-progress",
  Regression: "regression",
} as const;
export type RemediationReportKind =
  (typeof RemediationReportKind)[keyof typeof RemediationReportKind];

/* --------------------------------------------------------------- findings */

export interface RemediationFinding {
  id: ID;
  key: string;
  title: string;
  description: string;
  category: string;
  sourceModule: SourceModule;
  analyzer: AnalyzerId;
  severity: Severity;
  priority: Priority;
  confidence: number;
  project: string;
  module: string;
  file: string;
  line: number;
  status: IssueStatus;
  owner?: string;
  tags: string[];
  detectedAt: ISODateString;
  updatedAt: ISODateString;
  ageDays: number;
  autoFixable: boolean;
  fixConfidence: number;
  debtMinutes: number;
  occurrences: number;
  favorite: boolean;
}

export interface FindingFacets {
  categories: { value: string; count: number }[];
  modules: { value: SourceModule; count: number }[];
  severities: { value: Severity; count: number }[];
  statuses: { value: IssueStatus; count: number }[];
  projects: { value: string; count: number }[];
  owners: { value: string; count: number }[];
}

export interface SavedFindingView {
  id: ID;
  name: string;
  description?: string;
  params: QueryParams;
  shared: boolean;
  createdBy: string;
}

export interface FindingTimelineEvent {
  id: ID;
  at: ISODateString;
  actor: string;
  kind: "detected" | "triaged" | "assigned" | "fix-proposed" | "verified" | "resolved" | "comment";
  summary: string;
}

/* -------------------------------------------------------------- dashboard */

export interface RemediationOverview {
  cards: MetricCardModel[];
  issuesByCategory: { name: string; value: number }[];
  issuesBySeverity: { name: string; value: number }[];
  fixProgress: TimeSeriesPoint[];
  verificationStatus: { name: string; value: number }[];
  riskDistribution: { name: string; value: number }[];
  developerProductivity: TimeSeriesPoint[];
}

export interface RoadmapPhase {
  id: ID;
  order: number;
  title: string;
  rationale: string;
  findingIds: ID[];
  findingCount: number;
  severity: Severity;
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
  status: "pending" | "running" | "passed" | "failed";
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

export interface RelatedFindings {
  findingId: ID;
  duplicates: RemediationFinding[];
  connected: RemediationFinding[];
  rootCauseGroup: { id: ID; label: string; findings: RemediationFinding[] };
  repeated: { pattern: string; count: number; lastSeen: ISODateString }[];
  historical: { id: ID; title: string; resolvedAt: ISODateString; resolution: string }[];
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
  outcome: "success" | "reverted" | "rejected";
  note?: string;
}

export interface RemediationReport {
  id: ID;
  kind: RemediationReportKind;
  title: string;
  description: string;
  generatedAt: ISODateString;
  generatedBy: string;
  format: ExportFormat;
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

/* ------------------------------------------------------ service contracts */

export interface RemediationDashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<RemediationOverview>;
  getRoadmap(): Promise<RoadmapPhase[]>;
}

export interface FindingExplorerService {
  list(params?: QueryParams): Promise<Paginated<RemediationFinding>>;
  get(id: ID): Promise<RemediationFinding>;
  facets(): Promise<FindingFacets>;
  timeline(id: ID): Promise<FindingTimelineEvent[]>;
  updateStatus(ids: ID[], status: IssueStatus): Promise<RemediationFinding[]>;
  assign(ids: ID[], owner: string): Promise<RemediationFinding[]>;
  toggleFavorite(id: ID): Promise<RemediationFinding>;
  savedViews(): Promise<SavedFindingView[]>;
  saveView(view: Omit<SavedFindingView, "id">): Promise<SavedFindingView>;
  removeView(id: ID): Promise<void>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface RemediationRootCauseService {
  analyze(findingId: ID): Promise<RootCauseAnalysis>;
}

export interface AiExplanationService {
  explain(findingId: ID, audience: ExplanationAudience): Promise<AiExplanation>;
  audiences(): Promise<{ value: ExplanationAudience; label: string; description: string }[]>;
}

export interface SourceExplorerService {
  tree(findingId: ID): Promise<SourceNode>;
  file(findingId: ID, path: string): Promise<SourceFile>;
}

export interface DiffViewerService {
  diff(findingId: ID, optionId?: ID): Promise<FixDiff>;
}

export interface FixWorkspaceService {
  proposal(findingId: ID): Promise<FixProposal>;
  generate(findingId: ID): Promise<FixProposal>;
  selectOption(findingId: ID, optionId: ID): Promise<FixProposal>;
  decide(findingId: ID, decision: "accept" | "reject" | "draft" | "request-review"): Promise<FixProposal>;
}

export interface PatchGeneratorService {
  build(findingId: ID, optionId?: ID): Promise<PatchBundle>;
}

export interface RemediationVerificationService {
  history(findingId: ID): Promise<VerificationRun[]>;
  rerun(findingId: ID): Promise<VerificationRun>;
  setOutcome(runId: ID, outcome: VerificationOutcome): Promise<VerificationRun>;
}

export interface RegressionService {
  analyze(findingId: ID): Promise<RegressionAnalysis>;
}

export interface RemediationRiskService {
  analyze(findingId: ID): Promise<RiskAnalysis>;
  matrix(): Promise<RiskAnalysis[]>;
}

export interface ImpactAnalysisService {
  analyze(findingId: ID): Promise<ImpactAnalysis>;
  related(findingId: ID): Promise<RelatedFindings>;
}

export interface LearningService {
  list(params?: QueryParams): Promise<Paginated<LearningEntry>>;
  get(id: ID): Promise<LearningEntry>;
  rate(id: ID, usefulness: number): Promise<LearningEntry>;
}

export interface RemediationHistoryService {
  list(params?: QueryParams): Promise<Paginated<RemediationHistoryEntry>>;
}

export interface RemediationReportService {
  list(params?: QueryParams): Promise<Paginated<RemediationReport>>;
  generate(kind: RemediationReportKind, format: ExportFormat): Promise<RemediationReport>;
  export(id: ID, format: ExportFormat): Promise<Blob>;
}

export interface RemediationSettingsService {
  get(): Promise<RemediationSettings>;
  update(patch: Partial<RemediationSettings>): Promise<RemediationSettings>;
}
