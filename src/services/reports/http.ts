/**
 * HTTP adapter for Platform Reports backed by ASP.NET Core /api/v1/reports.
 */
import { httpFetch, httpFetchBlob } from "../http";
import type { ExportFormat, ReportLanguage } from "@/shared/enums";
import type { Paginated, QueryParams } from "@/shared/types";
import type { GeneratedReport, GeneratedReportService } from "./types";

interface ApiReportDto {
  id: string;
  scanId?: string | null;
  name: string;
  kind: string;
  engine: string;
  format: string;
  language: string;
  direction: string;
  status: string;
  sizeBytes: number;
  generatedBy: string;
  createdAt: string;
}

function mapGenerated(dto: ApiReportDto): GeneratedReport {
  return {
    id: dto.id,
    reportId: dto.kind,
    reportName: dto.name,
    module: "security",
    format: dto.format as ExportFormat,
    status: dto.status as GeneratedReport["status"],
    sizeBytes: dto.sizeBytes,
    generatedBy: dto.generatedBy,
    generatedAt: dto.createdAt,
    language: (dto.language as ReportLanguage) || "ar",
    direction: dto.direction === "ltr" ? "ltr" : "rtl",
    scanId: dto.scanId ?? undefined,
    engine: dto.engine,
  };
}

export const httpGeneratedReportService: GeneratedReportService = {
  list: async (params: QueryParams = {}) => {
    const sp = new URLSearchParams();
    if (params.page) sp.set("page", String(params.page));
    if (params.pageSize) sp.set("pageSize", String(params.pageSize));
    if (params.search?.trim()) sp.set("search", params.search.trim());
    const qs = sp.toString();
    const res = await httpFetch<Paginated<ApiReportDto>>(`/reports${qs ? `?${qs}` : ""}`);
    return { ...res, items: res.items.map(mapGenerated) };
  },
  generate: async (reportId, format, options) => {
    const created = await httpFetch<ApiReportDto>("/reports/generate", {
      method: "POST",
      body: JSON.stringify({
        kind: reportId,
        format,
        language: options?.language ?? "ar",
        scanId: options?.scanId,
        title: options?.title,
      }),
    });
    return mapGenerated(created);
  },
  remove: async () => undefined,
  download: async (id) => httpFetchBlob(`/reports/${id}/download`),
};
