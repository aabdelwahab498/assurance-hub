/** Platform Reports — commands. */
import type { Command, ExportFormat, ID } from "../common";
import type { ScheduledReportDraft } from "./dtos";

export type CreateScheduledReportCommand = Command<"reports.scheduled.create", { draft: ScheduledReportDraft }>;
export type UpdateScheduledReportCommand = Command<"reports.scheduled.update", { id: ID; patch: Partial<ScheduledReportDraft> }>;
export type RemoveScheduledReportCommand = Command<"reports.scheduled.remove", { id: ID }>;
export type SetScheduledReportEnabledCommand = Command<"reports.scheduled.setEnabled", { id: ID; enabled: boolean }>;
export type GenerateReportCommand = Command<"reports.generated.generate", { reportId: ID; format: ExportFormat }>;
export type RemoveGeneratedReportCommand = Command<"reports.generated.remove", { id: ID }>;

export type ReportsCommand =
  | CreateScheduledReportCommand | UpdateScheduledReportCommand | RemoveScheduledReportCommand
  | SetScheduledReportEnabledCommand | GenerateReportCommand | RemoveGeneratedReportCommand;
