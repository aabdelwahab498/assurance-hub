import type { DomainEvent, ID, IssueStatus, Severity } from "../common";
import type { AuditStatus, TaskStatus } from "./enums";
export type AuditStatusChangedEvent = DomainEvent<"seo.audit.statusChanged", { auditId: ID; from: AuditStatus; to: AuditStatus }>;
export type SeoIssueDetectedEvent = DomainEvent<"seo.issue.detected", { issueId: ID; severity: Severity; url: string }>;
export type SeoIssueStatusChangedEvent = DomainEvent<"seo.issue.statusChanged", { issueId: ID; from: IssueStatus; to: IssueStatus }>;
export type OptimizationTaskStatusChangedEvent = DomainEvent<"seo.task.statusChanged", { taskId: ID; from: TaskStatus; to: TaskStatus }>;
export type SeoEvent = AuditStatusChangedEvent | SeoIssueDetectedEvent | SeoIssueStatusChangedEvent | OptimizationTaskStatusChangedEvent;
