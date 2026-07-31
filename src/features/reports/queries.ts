/**
 * TanStack Query options for the Platform Reports module.
 * Every option resolves a shared service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import { reportCatalogueService, scheduledReportService, generatedReportService } from "@/services/reports";

const key = (...parts: unknown[]) => ["reports", ...parts];

export const reportCatalogueQuery = () =>
  queryOptions({ queryKey: key("catalogue"), queryFn: () => reportCatalogueService.list() });

export const reportDefinitionQuery = (id: ID) =>
  queryOptions({ queryKey: key("catalogue", id), queryFn: () => reportCatalogueService.getById(id) });

export const reportPreviewQuery = (id: ID) =>
  queryOptions({ queryKey: key("catalogue", id, "preview"), queryFn: () => reportCatalogueService.preview(id) });

export const scheduledReportsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("scheduled", params), queryFn: () => scheduledReportService.list(params) });

export const generatedReportsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("generated", params), queryFn: () => generatedReportService.list(params) });
