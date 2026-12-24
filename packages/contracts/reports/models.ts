/** Platform Reports — domain models. */
import type { ExportFormat, ID, ISODateString, ReportLanguage, ReportType } from "../common";
import type { ReportAudience, ReportDirection, ReportFrequency, ReportModule, ReportStatus } from "./enums";

export interface ReportDefinition {
  id: ID;
  name: string;
  module: ReportModule;
  type: ReportType;
  audience: ReportAudience;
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
  frequency: ReportFrequency;
  cron: string;
  format: ExportFormat;
  recipients: string[];
  enabled: boolean;
  nextRunAt: ISODateString;
  lastRunAt?: ISODateString;
  createdBy: string;
  createdAt: ISODateString;
}

export interface GeneratedReport {
  id: ID;
  reportId: ID;
  reportName: string;
  module: ReportModule;
  format: ExportFormat;
  status: ReportStatus;
  sizeBytes?: number;
  generatedBy: string;
  generatedAt: ISODateString;
  scheduledReportId?: ID;
  language?: ReportLanguage;
  direction?: ReportDirection;
  scanId?: ID;
  engine?: string;
}

export interface ReportPreview {
  sections: { title: string; summary: string }[];
}
