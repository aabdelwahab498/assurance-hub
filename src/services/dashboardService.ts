import { activities, buildSeries, health, projects } from "./dataset";
import { request } from "./http";
import type { ActivityItem, DashboardOverview, MetricCard, SystemHealthComponent } from "./types";

export interface DashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<DashboardOverview>;
  getActivities(limit?: number): Promise<ActivityItem[]>;
  getHealth(): Promise<SystemHealthComponent[]>;
}

const metrics: MetricCard[] = [
  { id: "projects", label: "Projects", value: 6, unit: "count", delta: 1, trend: "up" },
  { id: "active-scans", label: "Active Scans", value: 3, unit: "count", delta: 2, trend: "up" },
  {
    id: "automation-runs",
    label: "Automation Runs",
    value: 1284,
    unit: "count",
    delta: 8.4,
    trend: "up",
  },
  {
    id: "security-scans",
    label: "Security Scans",
    value: 342,
    unit: "count",
    delta: 3.1,
    trend: "up",
  },
  {
    id: "failed-tests",
    label: "Failed Tests",
    value: 47,
    unit: "count",
    delta: -12.6,
    trend: "down",
    intent: "warning",
  },
  {
    id: "critical-vulns",
    label: "Critical Vulnerabilities",
    value: 13,
    unit: "count",
    delta: 2,
    trend: "up",
    intent: "danger",
  },
  {
    id: "quality-score",
    label: "Code Quality Score",
    value: 82,
    unit: "score",
    delta: 1.8,
    trend: "up",
    intent: "success",
  },
  {
    id: "security-score",
    label: "Security Score",
    value: 76,
    unit: "score",
    delta: -2.3,
    trend: "down",
    intent: "warning",
  },
  {
    id: "coverage",
    label: "Test Coverage",
    value: 68.4,
    unit: "percent",
    delta: 0.9,
    trend: "up",
  },
  {
    id: "performance",
    label: "Performance Trend",
    value: 412,
    unit: "ms",
    delta: -6.2,
    trend: "down",
    intent: "success",
  },
];

const rangeToDays = { "7d": 7, "30d": 30, "90d": 90 } as const;

export const dashboardService: DashboardService = {
  getOverview: (range = "30d") =>
    request(`/dashboard/overview?range=${range}`, () => {
      const n = rangeToDays[range];
      return {
        metrics,
        scanHistory: buildSeries(n, [
          { key: "security", base: 14, amp: 6, seed: 1 },
          { key: "quality", base: 11, amp: 4, seed: 4 },
        ]),
        vulnerabilityTrend: buildSeries(n, [
          { key: "critical", base: 6, amp: 3, seed: 2 },
          { key: "high", base: 18, amp: 6, seed: 5 },
          { key: "medium", base: 40, amp: 9, seed: 7 },
        ]),
        testExecutionTrend: buildSeries(n, [
          { key: "passed", base: 320, amp: 60, seed: 3 },
          { key: "failed", base: 28, amp: 12, seed: 6 },
        ]),
        qualityTrend: buildSeries(n, [
          { key: "score", base: 78, amp: 5, seed: 8 },
          { key: "coverage", base: 64, amp: 6, seed: 9 },
        ]),
        activities,
        health,
      } satisfies DashboardOverview;
    }),
  getActivities: (limit = 7) =>
    request(`/dashboard/activities`, () => activities.slice(0, limit)),
  getHealth: () => request(`/dashboard/health`, () => health),
};

export const projectCount = projects.length;
