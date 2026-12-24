/**
 * Centralized platform enums — mirrors src/shared/enums/index.ts verbatim in value.
 * Implemented as `as const` objects + derived union types so they serialize
 * cleanly over the wire (ASP.NET Core string enums) while staying tree-shakable.
 * Every module in this package MUST import enum values from here — never redeclare them.
 */

export const Severity = {
  Critical: "critical",
  High: "high",
  Medium: "medium",
  Low: "low",
  Info: "info",
} as const;
export type Severity = (typeof Severity)[keyof typeof Severity];

export const Priority = {
  Critical: "critical",
  High: "high",
  Medium: "medium",
  Low: "low",
} as const;
export type Priority = (typeof Priority)[keyof typeof Priority];

export const ExecutionStatus = {
  Queued: "queued",
  Starting: "starting",
  Running: "running",
  Waiting: "waiting",
  Retrying: "retrying",
  Completed: "completed",
  Failed: "failed",
  Cancelled: "cancelled",
} as const;
export type ExecutionStatus = (typeof ExecutionStatus)[keyof typeof ExecutionStatus];

export const ExecutionResult = {
  Passed: "passed",
  Failed: "failed",
  Blocked: "blocked",
  Skipped: "skipped",
  Flaky: "flaky",
  Running: "running",
} as const;
export type ExecutionResult = (typeof ExecutionResult)[keyof typeof ExecutionResult];

export const RiskLevel = {
  Critical: "critical",
  High: "high",
  Moderate: "moderate",
  Low: "low",
  Negligible: "negligible",
} as const;
export type RiskLevel = (typeof RiskLevel)[keyof typeof RiskLevel];

export const EnvironmentType = {
  Production: "production",
  Staging: "staging",
  QA: "qa",
  Development: "development",
  Preview: "preview",
  Local: "local",
} as const;
export type EnvironmentType = (typeof EnvironmentType)[keyof typeof EnvironmentType];

export const PlatformType = {
  Web: "web",
  Api: "api",
  Mobile: "mobile",
  Desktop: "desktop",
  Service: "service",
} as const;
export type PlatformType = (typeof PlatformType)[keyof typeof PlatformType];

export const BrowserType = {
  Chromium: "chromium",
  Chrome: "chrome",
  Firefox: "firefox",
  Webkit: "webkit",
  Safari: "safari",
  Edge: "edge",
} as const;
export type BrowserType = (typeof BrowserType)[keyof typeof BrowserType];

export const DeviceType = {
  Desktop: "desktop",
  Laptop: "laptop",
  Tablet: "tablet",
  Phone: "phone",
  Emulator: "emulator",
} as const;
export type DeviceType = (typeof DeviceType)[keyof typeof DeviceType];

export const IssueStatus = {
  Open: "open",
  Triaged: "triaged",
  InProgress: "in-progress",
  Resolved: "resolved",
  Closed: "closed",
  Reopened: "reopened",
  Ignored: "ignored",
} as const;
export type IssueStatus = (typeof IssueStatus)[keyof typeof IssueStatus];

export const ApprovalStatus = {
  Draft: "draft",
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
  Expired: "expired",
} as const;
export type ApprovalStatus = (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const ReportType = {
  Execution: "execution",
  Coverage: "coverage",
  Security: "security",
  Quality: "quality",
  Compliance: "compliance",
  Release: "release",
  Executive: "executive",
} as const;
export type ReportType = (typeof ReportType)[keyof typeof ReportType];

export const ExportFormat = {
  Csv: "csv",
  Json: "json",
  Pdf: "pdf",
  Xlsx: "xlsx",
  Html: "html",
  Markdown: "markdown",
  Sarif: "sarif",
  JUnit: "junit",
} as const;
export type ExportFormat = (typeof ExportFormat)[keyof typeof ExportFormat];

export const ReportLanguage = {
  Arabic: "ar",
  English: "en",
} as const;
export type ReportLanguage = (typeof ReportLanguage)[keyof typeof ReportLanguage];

export const NotificationType = {
  Info: "info",
  Success: "success",
  Warning: "warning",
  Error: "error",
  Mention: "mention",
  Assignment: "assignment",
  System: "system",
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const UserRole = {
  Owner: "owner",
  Admin: "admin",
  Maintainer: "maintainer",
  Engineer: "engineer",
  Developer: "developer",
  Auditor: "auditor",
  Viewer: "viewer",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const Permission = {
  ProjectRead: "project:read",
  ProjectWrite: "project:write",
  ProjectDelete: "project:delete",
  ExecutionRun: "execution:run",
  ExecutionCancel: "execution:cancel",
  SecurityRead: "security:read",
  SecurityTriage: "security:triage",
  FixApply: "fix:apply",
  FixApprove: "fix:approve",
  ReportRead: "report:read",
  ReportExport: "report:export",
  TeamManage: "team:manage",
  SettingsManage: "settings:manage",
  IntegrationManage: "integration:manage",
  AuditRead: "audit:read",
} as const;
export type Permission = (typeof Permission)[keyof typeof Permission];

export const ThemeMode = {
  Light: "light",
  Dark: "dark",
  System: "system",
} as const;
export type ThemeMode = (typeof ThemeMode)[keyof typeof ThemeMode];

export const SortDirection = {
  Asc: "asc",
  Desc: "desc",
} as const;
export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

export const TriggerType = {
  Manual: "manual",
  Schedule: "schedule",
  GitPush: "git-push",
  PullRequest: "pull-request",
  Api: "api",
  Webhook: "webhook",
} as const;
export type TriggerType = (typeof TriggerType)[keyof typeof TriggerType];

export const IntegrationCategory = {
  Scm: "scm",
  Ci: "ci",
  IssueTracker: "issue-tracker",
  Messaging: "messaging",
  Cloud: "cloud",
  Observability: "observability",
  Identity: "identity",
} as const;
export type IntegrationCategory = (typeof IntegrationCategory)[keyof typeof IntegrationCategory];

/** Ordered lists for selects, sorting and severity ranking. */
export const SEVERITY_ORDER: Severity[] = [
  Severity.Critical,
  Severity.High,
  Severity.Medium,
  Severity.Low,
  Severity.Info,
];

export const PRIORITY_ORDER: Priority[] = [
  Priority.Critical,
  Priority.High,
  Priority.Medium,
  Priority.Low,
];

export const RISK_ORDER: RiskLevel[] = [
  RiskLevel.Critical,
  RiskLevel.High,
  RiskLevel.Moderate,
  RiskLevel.Low,
  RiskLevel.Negligible,
];
