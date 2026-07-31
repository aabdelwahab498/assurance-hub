import type { ExportFormat, ID, QueryParams } from "../common";
import type { IssueStatus } from "../common";
import type { AdvisorKind, SchemaTypeName, SeoReportKind, TaskStatus } from "./enums";
export interface UpdateSeoIssueStatusRequest { ids: ID[]; status: IssueStatus; note?: string; }
export interface AssignSeoIssueRequest { id: ID; assigneeId: ID; assigneeName: string; }
export interface ExportSeoIssuesRequest { params: QueryParams; format: ExportFormat; }
export interface GenerateAdvisorSuggestionsRequest { pageId: ID; kinds: AdvisorKind[]; tone?: string; keywords?: string[]; }
export interface ValidateSchemaRequest { json: Record<string, unknown>; type: SchemaTypeName; }
export interface SetTaskStatusRequest { id: ID; status: TaskStatus; note?: string; }
export interface GenerateSeoReportRequest { kind: SeoReportKind; auditId: ID; format: ExportFormat; sections?: string[]; recipients?: string[]; }
