/** AI Security Intelligence module — domain-specific enums. */

export const InvestigationStatus = {
  Queued: "queued",
  Analyzing: "analyzing",
  AwaitingReview: "awaiting-review",
  InRemediation: "in-remediation",
  Verifying: "verifying",
  Resolved: "resolved",
  Dismissed: "dismissed",
} as const;
export type InvestigationStatus = (typeof InvestigationStatus)[keyof typeof InvestigationStatus];

export const AnalysisKind = {
  RootCause: "root-cause",
  ThreatModel: "threat-model",
  AttackChain: "attack-chain",
  Recommendation: "recommendation",
  RiskScoring: "risk-scoring",
  Triage: "triage",
  FalsePositive: "false-positive",
} as const;
export type AnalysisKind = (typeof AnalysisKind)[keyof typeof AnalysisKind];

export const ConfidenceBand = {
  VeryHigh: "very-high",
  High: "high",
  Moderate: "moderate",
  Low: "low",
} as const;
export type ConfidenceBand = (typeof ConfidenceBand)[keyof typeof ConfidenceBand];

export const AttackChainStage = {
  InitialAccess: "initial-access",
  Execution: "execution",
  Persistence: "persistence",
  PrivilegeEscalation: "privilege-escalation",
  DefenseEvasion: "defense-evasion",
  CredentialAccess: "credential-access",
  Discovery: "discovery",
  LateralMovement: "lateral-movement",
  Collection: "collection",
  Exfiltration: "exfiltration",
  Impact: "impact",
} as const;
export type AttackChainStage = (typeof AttackChainStage)[keyof typeof AttackChainStage];

export const ThreatCategory = {
  Spoofing: "spoofing",
  Tampering: "tampering",
  Repudiation: "repudiation",
  InformationDisclosure: "information-disclosure",
  DenialOfService: "denial-of-service",
  ElevationOfPrivilege: "elevation-of-privilege",
} as const;
export type ThreatCategory = (typeof ThreatCategory)[keyof typeof ThreatCategory];

export const RiskDimension = {
  Business: "business",
  Technical: "technical",
  Operational: "operational",
  Compliance: "compliance",
} as const;
export type RiskDimension = (typeof RiskDimension)[keyof typeof RiskDimension];

export const KnowledgeSource = {
  Owasp: "owasp",
  Cwe: "cwe",
  Cvss: "cvss",
  Mitre: "mitre",
  Nist: "nist",
  Cis: "cis",
  InternalPolicy: "internal-policy",
  BestPractice: "best-practice",
} as const;
export type KnowledgeSource = (typeof KnowledgeSource)[keyof typeof KnowledgeSource];

export const AiTimelinePhase = {
  Finding: "finding",
  Validation: "validation",
  Investigation: "investigation",
  AiAnalysis: "ai-analysis",
  Recommendation: "recommendation",
  Approval: "approval",
  Implementation: "implementation",
  Verification: "verification",
  Resolved: "resolved",
} as const;
export type AiTimelinePhase = (typeof AiTimelinePhase)[keyof typeof AiTimelinePhase];

export const DeveloperArtifactKind = {
  DeveloperTask: "developer-task",
  BugReport: "bug-report",
  TechnicalExplanation: "technical-explanation",
  ImplementationNotes: "implementation-notes",
  TestingChecklist: "testing-checklist",
  RegressionChecklist: "regression-checklist",
  CommitMessage: "commit-message",
  PullRequestDescription: "pull-request-description",
} as const;
export type DeveloperArtifactKind = (typeof DeveloperArtifactKind)[keyof typeof DeveloperArtifactKind];

export const ExecutiveArtifactKind = {
  ExecutiveSummary: "executive-summary",
  ManagementReport: "management-report",
  RiskSummary: "risk-summary",
  BusinessImpact: "business-impact",
  PriorityRoadmap: "priority-roadmap",
  ComplianceSummary: "compliance-summary",
  PresentationReport: "presentation-report",
} as const;
export type ExecutiveArtifactKind = (typeof ExecutiveArtifactKind)[keyof typeof ExecutiveArtifactKind];

export const AiReportKind = {
  Investigation: "investigation",
  Executive: "executive",
  Developer: "developer",
  Risk: "risk",
  Compliance: "compliance",
} as const;
export type AiReportKind = (typeof AiReportKind)[keyof typeof AiReportKind];
