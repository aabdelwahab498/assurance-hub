/**
 * TanStack Query options for the Code Quality module.
 * Every option resolves a shared service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import {
  codeQualityGateService,
  qualityDashboardService,
  qualityHotspotService,
  qualityIssueService,
} from "@/services/quality";

const key = (...parts: unknown[]) => ["quality", ...parts];

export const qualityOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => qualityDashboardService.getOverview(range) });

export const qualityIssuesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("issues", params), queryFn: () => qualityIssueService.list(params) });

export const qualityIssueFacetsQuery = () =>
  queryOptions({ queryKey: key("issues", "facets"), queryFn: () => qualityIssueService.facets() });

export const qualityHotspotsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("hotspots", params), queryFn: () => qualityHotspotService.list(params) });

export const qualityGateRulesQuery = () =>
  queryOptions({ queryKey: key("gates", "rules"), queryFn: () => codeQualityGateService.rules() });

export const qualityRulesetsQuery = () =>
  queryOptions({ queryKey: key("gates", "rulesets"), queryFn: () => codeQualityGateService.rulesets() });

export type { ID };
