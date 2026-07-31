/** Finding module — domain-specific enums (not covered by ../common). */

/** Every module that can feed a finding into the unified explorer. */
export const FindingSource = {
  Security: "security",
  Quality: "code-quality",
  Seo: "seo",
  Ai: "ai-security",
  Automation: "automation",
  Performance: "performance",
  Accessibility: "accessibility",
  Business: "business",
  BackendAnalysis: "backend-analysis",
} as const;
export type FindingSource = (typeof FindingSource)[keyof typeof FindingSource];

export const FindingKind = {
  Vulnerability: "vulnerability",
  SecretExposure: "secret-exposure",
  CodeSmell: "code-smell",
  SeoIssue: "seo-issue",
  AiRisk: "ai-risk",
  TestFailure: "test-failure",
  ConfigurationDrift: "configuration-drift",
  ComplianceGap: "compliance-gap",
} as const;
export type FindingKind = (typeof FindingKind)[keyof typeof FindingKind];

export const TriageDecision = {
  Pending: "pending",
  Confirmed: "confirmed",
  FalsePositive: "false-positive",
  Duplicate: "duplicate",
  Suppressed: "suppressed",
  WontFix: "wont-fix",
} as const;
export type TriageDecision = (typeof TriageDecision)[keyof typeof TriageDecision];

export const SuppressionScope = {
  Instance: "instance",
  Rule: "rule",
  File: "file",
  Project: "project",
} as const;
export type SuppressionScope = (typeof SuppressionScope)[keyof typeof SuppressionScope];

export const ExploitMaturity = {
  Unproven: "unproven",
  ProofOfConcept: "proof-of-concept",
  Functional: "functional",
  Weaponized: "weaponized",
} as const;
export type ExploitMaturity = (typeof ExploitMaturity)[keyof typeof ExploitMaturity];
