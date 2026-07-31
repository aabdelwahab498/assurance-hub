/** Quality module — domain-specific enums. */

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
