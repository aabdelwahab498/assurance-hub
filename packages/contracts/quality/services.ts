/** Quality module — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, Paginated, QueryParams } from "../common";
import type { QualityIssueStatus } from "./enums";
import type { QualityGateRule, QualityHotspot, QualityIssue, QualityOverview, QualityRuleset } from "./models";

export interface QualityDashboardService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/quality/overview` */
  getOverview(range?: "7d" | "30d" | "90d"): Promise<QualityOverview>;
}

export interface QualityIssueService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/quality/issues` */
  list(params?: QueryParams): Promise<Paginated<QualityIssue>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/quality/issues/facets` */
  facets(): Promise<{ severities: { value: string; count: number }[]; statuses: { value: string; count: number }[] }>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/quality/issues/status` */
  updateStatus(ids: ID[], status: QualityIssueStatus): Promise<void>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/quality/issues/assign` */
  assign(ids: ID[], assignee: string): Promise<void>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/quality/issues/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface QualityHotspotService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/quality/hotspots` */
  list(params?: QueryParams): Promise<Paginated<QualityHotspot>>;
}

export interface QualityGateService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/quality/gate/rules` */
  rules(): Promise<QualityGateRule[]>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/quality/gate/rules/{id}` */
  updateRule(id: ID, patch: Partial<QualityGateRule>): Promise<QualityGateRule>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/quality/gate/rulesets` */
  rulesets(): Promise<QualityRuleset[]>;
}
