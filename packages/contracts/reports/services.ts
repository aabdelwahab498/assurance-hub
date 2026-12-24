/** Platform Reports — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, Paginated, QueryParams, ReportLanguage } from "../common";
import type { ScheduledReportDraft } from "./dtos";
import type { GeneratedReport, ReportDefinition, ReportPreview, ScheduledReport } from "./models";

export interface ReportCatalogueService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/reports/definitions` */
  list(): Promise<ReportDefinition[]>;
  /** Requires `Permission.ReportRead`. `GET /api/v1/reports/definitions/{id}` */
  getById(id: ID): Promise<ReportDefinition>;
  /** Requires `Permission.ReportRead`. `GET /api/v1/reports/definitions/{id}/preview` */
  preview(id: ID): Promise<ReportPreview>;
}

export interface ScheduledReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/reports/scheduled` */
  list(params?: QueryParams): Promise<Paginated<ScheduledReport>>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/reports/scheduled` */
  create(draft: ScheduledReportDraft): Promise<ScheduledReport>;
  /** Requires `Permission.ReportExport`. `PATCH /api/v1/reports/scheduled/{id}` */
  update(id: ID, patch: Partial<ScheduledReportDraft>): Promise<ScheduledReport>;
  /** Requires `Permission.ReportExport`. `DELETE /api/v1/reports/scheduled/{id}` */
  remove(id: ID): Promise<void>;
  /** Requires `Permission.ReportExport`. `PATCH /api/v1/reports/scheduled/{id}/enabled` */
  setEnabled(id: ID, enabled: boolean): Promise<ScheduledReport>;
}

export interface GeneratedReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/reports/generated` */
  list(params?: QueryParams): Promise<Paginated<GeneratedReport>>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/reports/generated` */
  generate(
    reportId: ID,
    format: ExportFormat,
    options?: { language?: ReportLanguage; scanId?: ID; title?: string },
  ): Promise<GeneratedReport>;
  /** Requires `Permission.ReportExport`. `DELETE /api/v1/reports/generated/{id}` */
  remove(id: ID): Promise<void>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/reports/generated/{id}/download` */
  download(id: ID): Promise<Blob>;
}
