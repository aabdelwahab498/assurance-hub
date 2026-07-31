/** Project-module-specific enums. */
export { PlatformType, RiskLevel, Severity } from "../common/enums";

export const RepositoryProvider = {
  GitHub: "github",
  GitLab: "gitlab",
  AzureDevOps: "azure-devops",
  Bitbucket: "bitbucket",
} as const;
export type RepositoryProvider = (typeof RepositoryProvider)[keyof typeof RepositoryProvider];

export const RepositoryVisibility = {
  Private: "private",
  Internal: "internal",
  Public: "public",
} as const;
export type RepositoryVisibility = (typeof RepositoryVisibility)[keyof typeof RepositoryVisibility];

export const ProjectStatus = {
  Active: "active",
  Archived: "archived",
  Scanning: "scanning",
} as const;
export type ProjectStatus = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const PipelineStatus = {
  Passing: "passing",
  Failing: "failing",
  Running: "running",
  Unknown: "unknown",
} as const;
export type PipelineStatus = (typeof PipelineStatus)[keyof typeof PipelineStatus];

export const ProjectMemberRole = {
  Owner: "owner",
  Maintainer: "maintainer",
  Developer: "developer",
  Viewer: "viewer",
} as const;
export type ProjectMemberRole = (typeof ProjectMemberRole)[keyof typeof ProjectMemberRole];
