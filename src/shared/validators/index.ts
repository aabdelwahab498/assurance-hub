/**
 * Centralized Zod validation schemas.
 * Forms and (future) API request bodies validate through these — never inline.
 */
import { z } from "zod";
import {
  ApprovalStatus,
  EnvironmentType,
  ExecutionResult,
  ExecutionStatus,
  ExportFormat,
  NotificationType,
  PlatformType,
  Priority,
  ReportType,
  Severity,
  ThemeMode,
  TriggerType,
  UserRole,
} from "@/shared/enums";
import { patterns } from "@/shared/utils/validation";

const enumValues = <T extends Record<string, string>>(source: T) =>
  z.enum(Object.values(source) as [string, ...string[]]);

export const idSchema = z.string().min(1, "Required");
export const isoDateSchema = z.string().datetime({ offset: true }).or(z.string().min(1));
export const tagsSchema = z.array(z.string().min(1)).max(20).default([]);

export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(200).default(10),
});

export const querySchema = paginationSchema.extend({
  search: z.string().max(200).optional(),
  sortBy: z.string().optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
});

export const repositorySchema = z.object({
  name: z.string().min(2, "Repository name is required").max(120),
  provider: z.enum(["github", "gitlab", "azure-devops", "bitbucket"]),
  url: z.string().regex(patterns.url, "Enter a valid repository URL"),
  defaultBranch: z.string().min(1).default("main"),
  visibility: z.enum(["private", "internal", "public"]).default("private"),
});
export type RepositoryInput = z.infer<typeof repositorySchema>;

export const projectSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters").max(120),
  key: z.string().regex(patterns.projectKey, "Use 2-10 uppercase letters or digits"),
  description: z.string().max(500).default(""),
  platform: enumValues(PlatformType),
  workspaceId: idSchema,
  tags: tagsSchema,
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const environmentSchema = z.object({
  name: z.string().min(2, "Environment name is required").max(80),
  type: enumValues(EnvironmentType),
  platform: enumValues(PlatformType),
  baseUrl: z.string().regex(patterns.url, "Enter a valid base URL"),
  region: z.string().max(40).optional(),
  variables: z.record(z.string(), z.string()).default({}),
});
export type EnvironmentInput = z.infer<typeof environmentSchema>;

export const testSuiteSchema = z.object({
  name: z.string().min(3, "Suite name is required").max(120),
  description: z.string().max(500).default(""),
  projectId: idSchema,
  priority: enumValues(Priority),
  platform: enumValues(PlatformType).optional(),
  tags: tagsSchema,
});
export type TestSuiteInput = z.infer<typeof testSuiteSchema>;

export const testCaseSchema = z.object({
  title: z.string().min(3, "Title is required").max(160),
  description: z.string().max(1000).default(""),
  suiteId: idSchema,
  priority: enumValues(Priority),
  automationStatus: z.enum(["automated", "semi-automated", "manual", "not-automated"]),
  tags: tagsSchema,
  estimatedDurationMs: z.number().int().nonnegative().default(0),
});
export type TestCaseInput = z.infer<typeof testCaseSchema>;

export const executionSchema = z.object({
  projectId: idSchema,
  suiteId: idSchema.optional(),
  environmentId: idSchema,
  branch: z.string().min(1).default("main"),
  trigger: enumValues(TriggerType),
  parallelism: z.number().int().min(1).max(64).default(4),
  retries: z.number().int().min(0).max(5).default(1),
});
export type ExecutionInput = z.infer<typeof executionSchema>;

export const executionFilterSchema = z.object({
  status: enumValues(ExecutionStatus).optional(),
  result: enumValues(ExecutionResult).optional(),
  environmentId: idSchema.optional(),
});

export const scheduleSchema = z.object({
  name: z.string().min(3).max(120),
  cron: z.string().regex(patterns.cron, "Enter a valid 5-field cron expression"),
  timezone: z.string().min(1),
  environmentId: idSchema,
  targetSuiteIds: z.array(idSchema).min(1, "Select at least one suite"),
  enabled: z.boolean().default(true),
});
export type ScheduleInput = z.infer<typeof scheduleSchema>;

export const reportSchema = z.object({
  name: z.string().min(3).max(120),
  type: enumValues(ReportType),
  format: enumValues(ExportFormat),
  projectId: idSchema.optional(),
  from: isoDateSchema,
  to: isoDateSchema,
});
export type ReportInput = z.infer<typeof reportSchema>;

export const userSchema = z.object({
  name: z.string().min(2, "Full name is required").max(120),
  email: z.string().regex(patterns.email, "Enter a valid email address"),
  role: enumValues(UserRole),
  title: z.string().max(80).optional(),
  teamIds: z.array(idSchema).default([]),
});
export type UserInput = z.infer<typeof userSchema>;

export const notificationSchema = z.object({
  type: enumValues(NotificationType),
  title: z.string().min(1).max(160),
  body: z.string().max(1000).default(""),
  href: z.string().optional(),
});
export type NotificationInput = z.infer<typeof notificationSchema>;

export const settingsSchema = z.object({
  theme: enumValues(ThemeMode),
  density: z.enum(["comfortable", "compact"]),
  language: z.string().min(2).max(5),
  emailDigest: z.boolean(),
  defaultWorkspaceId: idSchema.optional(),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

export const commentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(4000),
  mentions: z.array(idSchema).default([]),
});
export type CommentInput = z.infer<typeof commentSchema>;

export const approvalSchema = z.object({
  status: enumValues(ApprovalStatus),
  note: z.string().max(1000).optional(),
});

export const severitySchema = enumValues(Severity);
