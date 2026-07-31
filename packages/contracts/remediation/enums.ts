/** Remediation module — domain-specific enums (not covered by ../common). */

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

export const VerificationStepStatus = {
  Pending: "pending",
  Running: "running",
  Passed: "passed",
  Failed: "failed",
} as const;
export type VerificationStepStatus = (typeof VerificationStepStatus)[keyof typeof VerificationStepStatus];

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
export type RemediationReportKind = (typeof RemediationReportKind)[keyof typeof RemediationReportKind];

export const RemediationHistoryOutcome = {
  Success: "success",
  Reverted: "reverted",
  Rejected: "rejected",
} as const;
export type RemediationHistoryOutcome = (typeof RemediationHistoryOutcome)[keyof typeof RemediationHistoryOutcome];

export const FixDecision = {
  Accept: "accept",
  Reject: "reject",
  Draft: "draft",
  RequestReview: "request-review",
} as const;
export type FixDecision = (typeof FixDecision)[keyof typeof FixDecision];
