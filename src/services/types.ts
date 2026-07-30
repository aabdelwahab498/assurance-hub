/**
 * Shared service-layer types.
 * These contracts are backend-agnostic and will be fulfilled by an
 * ASP.NET Core API in a later volume. UI code MUST only depend on these.
 */

export type ISODateString = string;

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface QueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  filters?: Record<string, string | string[] | undefined>;
}

export type Severity = "critical" | "high" | "medium" | "low";
export type TrendDirection = "up" | "down" | "flat";

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type Provider = "github" | "gitlab" | "azure-devops" | "bitbucket";

export interface ProjectMember {
  id: string;
  name: string;
  email: string;
  role: "owner" | "maintainer" | "developer" | "viewer";
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  provider: Provider;
  repositoryUrl: string;
  defaultBranch: string;
  branches: string[];
  languages: { name: string; percentage: number }[];
  framework: string;
  environment: "production" | "staging" | "development";
  pipeline: {
    provider: string;
    status: "passing" | "failing" | "running" | "unknown";
    lastRunAt: ISODateString;
    durationSeconds: number;
  };
  tags: string[];
  members: ProjectMember[];
  qualityScore: number;
  securityScore: number;
  coverage: number;
  openVulnerabilities: Record<Severity, number>;
  lastScanAt: ISODateString;
  status: "active" | "archived" | "scanning";
}

export interface MetricCard {
  id: string;
  label: string;
  value: number;
  unit?: "count" | "percent" | "score" | "ms";
  delta?: number;
  trend?: TrendDirection;
  intent?: "default" | "success" | "warning" | "danger";
}

export interface TimeSeriesPoint {
  date: ISODateString;
  [series: string]: number | string;
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  kind: "scan" | "automation" | "security" | "quality" | "member" | "fix";
  createdAt: ISODateString;
}

export interface SystemHealthComponent {
  id: string;
  name: string;
  status: "operational" | "degraded" | "outage";
  latencyMs: number;
  uptime: number;
}

export interface DashboardOverview {
  metrics: MetricCard[];
  scanHistory: TimeSeriesPoint[];
  vulnerabilityTrend: TimeSeriesPoint[];
  testExecutionTrend: TimeSeriesPoint[];
  qualityTrend: TimeSeriesPoint[];
  activities: ActivityItem[];
  health: SystemHealthComponent[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "engineer" | "auditor";
  organization: string;
  avatarUrl?: string;
}

export interface Session {
  user: AuthUser;
  token: string;
  expiresAt: ISODateString;
}
