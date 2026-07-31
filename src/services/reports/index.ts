/**
 * Platform Reports — local service adapters.
 * Each adapter satisfies a contract from `./types` via the shared `request()` transport.
 */
import { paginateItems, applyQuery, toCsvBlob } from "../core/repository";
import { request } from "../http";
import type { ExportFormat } from "@/shared/enums";
import type { ID, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  GeneratedReport,
  GeneratedReportService,
  ReportCatalogueService,
  ReportDefinition,
  ScheduledReport,
  ScheduledReportDraft,
  ScheduledReportService,
} from "./types";

let scheduled: ScheduledReport[] = [...db.scheduledReports];
let generated: GeneratedReport[] = [...db.generatedReports];

export const reportCatalogueService: ReportCatalogueService = {
  list: () => request("/reports/catalogue", () => db.reportDefinitions),
  getById: (id) =>
    request(`/reports/catalogue/${id}`, () => {
      const found = db.reportDefinitions.find((r) => r.id === id);
      if (!found) throw new Error(`Report definition "${id}" was not found.`);
      return found;
    }),
  preview: (id) =>
    request(`/reports/catalogue/${id}/preview`, () => {
      const def = db.reportDefinitions.find((r) => r.id === id);
      if (!def) throw new Error(`Report definition "${id}" was not found.`);
      return {
        sections: def.sections.map((title) => ({
          title,
          summary: `Preview data for "${title}" is compiled from the latest ${def.module} module snapshot.`,
        })),
      };
    }),
};

export const scheduledReportService: ScheduledReportService = {
  list: (params = {}) =>
    request("/reports/scheduled", () => {
      const filtered = applyQuery(scheduled, params, ["reportName", "createdBy"], ["frequency", "enabled", "format"]);
      return paginateItems(filtered, params, 10);
    }),
  create: (draft) =>
    request("/reports/scheduled", () => {
      const report = db.reportDefinitions.find((r) => r.id === draft.reportId);
      const entry: ScheduledReport = {
        id: `sch-rpt-${Date.now().toString(36)}`,
        reportId: draft.reportId,
        reportName: report?.name ?? "Unknown report",
        frequency: draft.frequency,
        cron: draft.cron,
        format: draft.format,
        recipients: draft.recipients,
        enabled: draft.enabled,
        nextRunAt: new Date(Date.now() + 86400000).toISOString(),
        createdBy: "You",
        createdAt: new Date().toISOString(),
      };
      scheduled = [entry, ...scheduled];
      return entry;
    }),
  update: (id, patch) =>
    request(`/reports/scheduled/${id}`, () => {
      let updated: ScheduledReport | undefined;
      scheduled = scheduled.map((s) => {
        if (s.id !== id) return s;
        const report = patch.reportId ? db.reportDefinitions.find((r) => r.id === patch.reportId) : undefined;
        updated = { ...s, ...patch, reportName: report?.name ?? s.reportName };
        return updated;
      });
      if (!updated) throw new Error(`Scheduled report "${id}" was not found.`);
      return updated;
    }),
  remove: (id) =>
    request(`/reports/scheduled/${id}`, () => {
      scheduled = scheduled.filter((s) => s.id !== id);
    }),
  setEnabled: (id, enabled) =>
    request(`/reports/scheduled/${id}/enabled`, () => {
      let updated: ScheduledReport | undefined;
      scheduled = scheduled.map((s) => {
        if (s.id !== id) return s;
        updated = { ...s, enabled };
        return updated;
      });
      if (!updated) throw new Error(`Scheduled report "${id}" was not found.`);
      return updated;
    }),
};

function sizeForFormat(format: ExportFormat) {
  const base = { pdf: 2_400_000, csv: 180_000, xlsx: 620_000, json: 90_000, html: 340_000, sarif: 210_000, junit: 130_000 };
  return base[format] ?? 500_000;
}

export const generatedReportService: GeneratedReportService = {
  list: (params = {}) =>
    request("/reports/generated", () => {
      const filtered = applyQuery(generated, params, ["reportName", "generatedBy"], ["module", "status", "format"]);
      return paginateItems(filtered, params, 10);
    }),
  generate: (reportId, format) =>
    request("/reports/generated", () => {
      const def = db.reportDefinitions.find((r) => r.id === reportId);
      if (!def) throw new Error(`Report definition "${reportId}" was not found.`);
      const entry: GeneratedReport = {
        id: `gen-rpt-${Date.now().toString(36)}`,
        reportId,
        reportName: def.name,
        module: def.module,
        format,
        status: "ready",
        sizeBytes: sizeForFormat(format),
        generatedBy: "You",
        generatedAt: new Date().toISOString(),
      };
      generated = [entry, ...generated];
      return entry;
    }),
  remove: (id) =>
    request(`/reports/generated/${id}`, () => {
      generated = generated.filter((g) => g.id !== id);
    }),
  download: (id) =>
    request(`/reports/generated/${id}/download`, () => {
      const entry = generated.find((g) => g.id === id);
      if (!entry) throw new Error(`Generated report "${id}" was not found.`);
      return toCsvBlob([
        { report: entry.reportName, module: entry.module, format: entry.format, generatedAt: entry.generatedAt, generatedBy: entry.generatedBy },
      ]);
    }),
};

export * from "./types";
