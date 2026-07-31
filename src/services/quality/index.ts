import { paginate, request } from "../http";
import { registerServices } from "@/shared/services";
import { applyQuery } from "../security";
import type { ExportFormat } from "@/shared/enums";
import type { ID, MetricCardModel, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  QualityDashboardService,
  QualityGateRule,
  QualityGateService,
  QualityHotspotService,
  QualityIssue,
  QualityIssueService,
  QualityIssueStatus,
} from "./types";

function toBlob(rows: Record<string, unknown>[], format: ExportFormat) {
  if (format === "json") return new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  const headers = Object.keys(rows[0] ?? {});
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  return new Blob([csv], { type: "text/csv" });
}

const dashboardMetrics = (): MetricCardModel[] => {
  const last = db.trend[db.trend.length - 1];
  return [
    { id: "m-maintainability", label: "Maintainability", value: last.maintainability, unit: "score", delta: 3, intent: "success", helpText: "weighted portfolio average" },
    { id: "m-coverage", label: "Coverage", value: last.coverage, unit: "percent", delta: 2, intent: "success" },
    { id: "m-duplication", label: "Duplication", value: last.duplication, unit: "percent", delta: -1, intent: "warning" },
    { id: "m-complexity", label: "Avg. Complexity", value: last.complexity, unit: "count", delta: 1, intent: "warning" },
    { id: "m-debt", label: "Technical Debt", value: last.techDebtHours, unit: "count", delta: -18, intent: "success", helpText: "hours to remediate" },
    { id: "m-open", label: "Open Issues", value: db.issues.filter((i) => i.status === "open").length, delta: -6, intent: "warning" },
    { id: "m-critical", label: "Critical Issues", value: db.issues.filter((i) => i.severity === "critical").length, delta: 0, intent: "danger" },
    { id: "m-hotspots", label: "High-risk Files", value: db.hotspots.filter((h) => h.maintainabilityRating === "D" || h.maintainabilityRating === "E").length, delta: -2, intent: "warning" },
  ];
};

export const qualityDashboardService: QualityDashboardService = {
  getOverview: (range = "30d") =>
    request("/quality/overview", () => {
      const span = range === "7d" ? 7 : 30;
      return {
        metrics: dashboardMetrics(),
        trend: db.trend.slice(-span),
        issuesBySeverity: db.issuesBySeverity,
        issuesByType: db.issuesByType,
        topHotspots: db.hotspots.slice(0, 6),
      };
    }),
};

export const qualityIssueService: QualityIssueService = {
  list: (params = {}) =>
    request("/quality/issues", () => {
      const filtered = applyQuery(db.issues, params, ["rule", "message", "file", "project", "assignee"], ["severity", "status", "ruleType", "project"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 20);
    }),
  facets: () =>
    request("/quality/issues/facets", () => {
      const count = (key: keyof QualityIssue) => {
        const map = new Map<string, number>();
        for (const i of db.issues) map.set(String(i[key]), (map.get(String(i[key])) ?? 0) + 1);
        return [...map.entries()].map(([value, c]) => ({ value, count: c }));
      };
      return { severities: count("severity"), statuses: count("status") };
    }),
  updateStatus: (ids: ID[], status: QualityIssueStatus) =>
    request("/quality/issues/status", () => {
      db.issues.forEach((i) => {
        if (ids.includes(i.id)) {
          i.status = status;
          i.updatedAt = new Date().toISOString();
        }
      });
    }),
  assign: (ids: ID[], assignee: string) =>
    request("/quality/issues/assign", () => {
      db.issues.forEach((i) => {
        if (ids.includes(i.id)) i.assignee = assignee;
      });
    }),
  export: (params, format) =>
    request("/quality/issues/export", () => {
      const filtered = applyQuery(db.issues, params, ["rule", "message", "file"], ["severity", "status"]);
      return toBlob(filtered as unknown as Record<string, unknown>[], format);
    }),
};

export const qualityHotspotService: QualityHotspotService = {
  list: (params = {}) =>
    request("/quality/hotspots", () => {
      const filtered = applyQuery(db.hotspots, params, ["file", "project"], ["maintainabilityRating", "project"]);
      return paginate(filtered, params.page ?? 1, params.pageSize ?? 20);
    }),
};

export const codeQualityGateService: QualityGateService = {
  rules: () => request("/quality/gates/rules", () => db.gateRules),
  updateRule: (id: ID, patch: Partial<QualityGateRule>) =>
    request(`/quality/gates/rules/${id}`, () => {
      const rule = db.gateRules.find((r) => r.id === id);
      if (!rule) throw new Error(`Rule ${id} not found`);
      Object.assign(rule, patch);
      return rule;
    }),
  rulesets: () => request("/quality/rulesets", () => db.rulesets),
};

registerServices({
  qualityDashboardService,
  qualityIssueService,
  qualityHotspotService,
  codeQualityGateService,
});
