/** Release Readiness Center — enums. */
export const ReleaseStatus = {
  Draft: "draft",
  InProgress: "in-progress",
  Blocked: "blocked",
  AwaitingApproval: "awaiting-approval",
  Approved: "approved",
  Rejected: "rejected",
  Released: "released",
  RolledBack: "rolled-back",
} as const;
export type ReleaseStatus = (typeof ReleaseStatus)[keyof typeof ReleaseStatus];

export const ApplicationType = {
  Website: "website",
  Api: "api",
  Saas: "saas",
  Mobile: "mobile",
  Desktop: "desktop",
  Internal: "internal-system",
} as const;
export type ApplicationType = (typeof ApplicationType)[keyof typeof ApplicationType];

export const ReleaseDimension = {
  Automation: "automation",
  Security: "security",
  Performance: "performance",
  Accessibility: "accessibility",
  Seo: "seo",
  Compliance: "compliance",
  BusinessLogic: "business-logic",
  AiReview: "ai-review",
  DeveloperReview: "developer-review",
} as const;
export type ReleaseDimension = (typeof ReleaseDimension)[keyof typeof ReleaseDimension];

export const GateStatus = {
  Passed: "passed",
  Warning: "warning",
  Failed: "failed",
  Pending: "pending",
  Skipped: "skipped",
  Overridden: "overridden",
} as const;
export type GateStatus = (typeof GateStatus)[keyof typeof GateStatus];

export const PipelineStageStatus = {
  Pending: "pending",
  Running: "running",
  Passed: "passed",
  Warning: "warning",
  Failed: "failed",
  Blocked: "blocked",
  Skipped: "skipped",
} as const;
export type PipelineStageStatus = (typeof PipelineStageStatus)[keyof typeof PipelineStageStatus];

export const CheckStatus = {
  Pass: "pass",
  Warn: "warn",
  Fail: "fail",
  NotApplicable: "not-applicable",
  Pending: "pending",
} as const;
export type CheckStatus = (typeof CheckStatus)[keyof typeof CheckStatus];

export const ReleaseKind = {
  Major: "major",
  Minor: "minor",
  Patch: "patch",
  Hotfix: "hotfix",
  Rollback: "rollback",
} as const;
export type ReleaseKind = (typeof ReleaseKind)[keyof typeof ReleaseKind];

export type CheckCategory = "business-validation" | "accessibility" | "performance" | "seo" | "compliance";
