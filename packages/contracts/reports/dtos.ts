/** Platform Reports — DTOs. */
import type { ExportFormat, ID, ReportLanguage } from "../common";
import type { ReportFrequency } from "./enums";

export interface ScheduledReportDraft {
  reportId: string;
  frequency: ReportFrequency;
  cron: string;
  format: ExportFormat;
  recipients: string[];
  enabled: boolean;
}

export interface GenerateReportRequest {
  reportId: ID;
  format: ExportFormat;
  language?: ReportLanguage;
  scanId?: ID;
  title?: string;
}
