/** Platform Reports — DTOs. */
import type { ExportFormat } from "../common";
import type { ReportFrequency } from "./enums";

export interface ScheduledReportDraft {
  reportId: string;
  frequency: ReportFrequency;
  cron: string;
  format: ExportFormat;
  recipients: string[];
  enabled: boolean;
}
