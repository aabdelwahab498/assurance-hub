/** Platform Reports — domain events. */
import type { DomainEvent, ID } from "../common";
import type { ReportStatus } from "./enums";

export type ReportGeneratedEvent = DomainEvent<"reports.generated.completed", { reportId: ID; status: ReportStatus }>;
export type ScheduledReportRunEvent = DomainEvent<"reports.scheduled.ran", { scheduledReportId: ID; generatedReportId: ID }>;

export type ReportsEvent = ReportGeneratedEvent | ScheduledReportRunEvent;
