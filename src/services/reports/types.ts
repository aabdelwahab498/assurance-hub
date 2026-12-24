/**
 * Platform Reports — domain models and service contracts.
 * INTERFACES ONLY. Shaped so an ASP.NET Core API can satisfy them verbatim.
 */
import type { ExportFormat, ReportLanguage, ReportType } from "@/shared/enums";
import type { ID, ISODateString, Paginated, QueryParams } from "@/shared/types";

export type ReportModule =
  | "release"
  | "automation"
  | "security"
  | "quality"
  | "ai-review"
  | "compliance"
  | "platform";

export interface ReportDefinition {
  id: ID;
  name: string;
  module: ReportModule;
  type: ReportType;
  audience: "executive" | "developer" | "qa" | "security" | "compliance" | "client";
  description: string;
  sections: string[];
  formats: ExportFormat[];
  supportedLanguages?: ReportLanguage[];
  defaultLanguage?: ReportLanguage;
  lastGeneratedAt?: ISODateString;
}

export interface ScheduledReport {
  id: ID;
  reportId: ID;
  reportName: string;
  frequency: "daily" | "weekly" | "monthly" | "custom";
  cron: string;
  format: ExportFormat;
  recipients: string[];
  enabled: boolean;
  nextRunAt: ISODateString;
  lastRunAt?: ISODateString;
  createdBy: string;
  createdAt: ISODateString;
}

export interface ScheduledReportDraft {
  reportId: string;
  frequency: ScheduledReport["frequency"];
  cron: string;
  format: ExportFormat;
  recipients: string[];
  enabled: boolean;
}

export interface GeneratedReport {
  id: ID;
  reportId: ID;
  reportName: string;
  module: ReportModule;
  format: ExportFormat;
  status: "queued" | "generating" | "ready" | "failed";
  sizeBytes?: number;
  generatedBy: string;
  generatedAt: ISODateString;
  scheduledReportId?: ID;
  language?: ReportLanguage;
  direction?: "rtl" | "ltr";
  scanId?: ID;
  engine?: string;
}

export interface ReportCatalogueService {
  list(): Promise<ReportDefinition[]>;
  getById(id: ID): Promise<ReportDefinition>;
  preview(id: ID): Promise<{ sections: { title: string; summary: string }[] }>;
}

export interface ScheduledReportService {
  list(params?: QueryParams): Promise<Paginated<ScheduledReport>>;
  create(draft: ScheduledReportDraft): Promise<ScheduledReport>;
  update(id: ID, patch: Partial<ScheduledReportDraft>): Promise<ScheduledReport>;
  remove(id: ID): Promise<void>;
  setEnabled(id: ID, enabled: boolean): Promise<ScheduledReport>;
}

export interface GeneratedReportService {
  list(params?: QueryParams): Promise<Paginated<GeneratedReport>>;
  generate(
    reportId: ID,
    format: ExportFormat,
    options?: { language?: ReportLanguage; scanId?: ID; title?: string },
  ): Promise<GeneratedReport>;
  remove(id: ID): Promise<void>;
  download(id: ID): Promise<Blob>;
}
