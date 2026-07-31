import type { Command, ID, IssueStatus } from "../common";
import type { AuditDraft } from "./models";
import type { AdvisorKind, TaskStatus } from "./enums";
export type CreateAuditCommand = Command<"seo.audit.create", { draft: AuditDraft }>;
export type RunAuditCommand = Command<"seo.audit.run", { id: ID }>;
export type PauseAuditCommand = Command<"seo.audit.pause", { id: ID }>;
export type CancelAuditCommand = Command<"seo.audit.cancel", { id: ID }>;
export type UpdateIssueStatusCommand = Command<"seo.issue.updateStatus", { ids: ID[]; status: IssueStatus; note?: string }>;
export type AssignIssueCommand = Command<"seo.issue.assign", { id: ID; assigneeId: ID; assigneeName: string }>;
export type RecheckIssueCommand = Command<"seo.issue.recheck", { id: ID }>;
export type GenerateAdvisorSuggestionsCommand = Command<"seo.advisor.generate", { pageId: ID; kinds: AdvisorKind[] }>;
export type AcceptAdvisorSuggestionCommand = Command<"seo.advisor.accept", { id: ID }>;
export type RejectAdvisorSuggestionCommand = Command<"seo.advisor.reject", { id: ID; reason?: string }>;
export type SetTaskStatusCommand = Command<"seo.task.setStatus", { id: ID; status: TaskStatus; note?: string }>;
export type AssignTaskCommand = Command<"seo.task.assign", { id: ID; ownerId: ID; ownerName: string }>;
export type SeoCommand =
  | CreateAuditCommand | RunAuditCommand | PauseAuditCommand | CancelAuditCommand | UpdateIssueStatusCommand
  | AssignIssueCommand | RecheckIssueCommand | GenerateAdvisorSuggestionsCommand | AcceptAdvisorSuggestionCommand
  | RejectAdvisorSuggestionCommand | SetTaskStatusCommand | AssignTaskCommand;
