/**
 * HTTP adapters for Security Scans, Findings, and Reports backed by ASP.NET Core /api/v1.
 * Activated only when the VulnRevealer HTTP Feature Flag is enabled.
 */
import { httpFetch, httpFetchBlob } from "../http";
import type { ExportFormat, IssueStatus, ReportLanguage, Severity } from "@/shared/enums";
import type { ID, Paginated, QueryParams } from "@/shared/types";
import type {
  AssetType,
  ScanLogLine,
  ScanProfile,
  ScanProfileKind,
  ScanService,
  SecurityDomain,
  SecurityReportDefinition,
  SecurityReportService,
  SecurityScan,
  VerificationState,
  Vulnerability,
  VulnerabilityService,
  VulnRevealerMode,
} from "./types";

interface ApiSeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
}

interface ApiSecurityScanDto {
  id: string;
  name: string;
  engine: string;
  profile: string;
  executionMode: string;
  isolationMode: string;
  reportLanguage: string;
  domains: string[];
  targets: { label: string; type: string; identifier: string }[];
  status: string;
  progress: number;
  currentPhase: string;
  triggeredBy: string;
  baselineScanId?: string | null;
  findings: ApiSeverityCounts;
  requestsSent: number;
  durationMs: number;
  coverageSummary?: {
    complete: boolean;
    executedChecks: number;
    totalChecks: number;
    skippedChecks: number;
    gaps: string[];
  } | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiFindingDto {
  id: string;
  key: string;
  scanId: string;
  engine: string;
  fingerprint: string;
  title: string;
  description: string;
  domain: string;
  category: string;
  severity: string;
  status: string;
  ruleId: string;
  cwe?: string | null;
  owasp?: string | null;
  cvssScore: number;
  confidence: string;
  location: string;
  filePath?: string | null;
  lineNumber?: number | null;
  url?: string | null;
  evidenceSummary: string;
  remediationSteps: string;
  counterevidence?: string | null;
  verificationState: string;
  assignee?: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  lastVerifiedAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiSecurityReportDto {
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
  updatedAt: string;
}

function toQueryString(params: QueryParams = {}): string {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.pageSize) sp.set("pageSize", String(params.pageSize));
  if (params.search?.trim()) sp.set("search", params.search.trim());
  for (const [key, value] of Object.entries(params.filters ?? {})) {
    if (value !== undefined && value !== "" && value !== "all") {
      sp.set(key, Array.isArray(value) ? value.join(",") : String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function mapScan(dto: ApiSecurityScanDto): SecurityScan {
  return {
    id: dto.id,
    name: dto.name,
    profile: (dto.profile as ScanProfileKind) || "quick",
    engines: [dto.engine || "vulnrevealer-deterministic"],
    domains: (dto.domains as SecurityDomain[]) ?? [],
    targets: (dto.targets ?? []).map((t, idx) => ({
      assetId: `${dto.id}-t-${idx}`,
      assetName: t.label || t.identifier,
      type: (t.type as AssetType) || "repository",
    })),
    status: dto.status as SecurityScan["status"],
    progress: dto.progress,
    currentPhase: dto.currentPhase,
    triggeredBy: dto.triggeredBy,
    startedAt: dto.startedAt ?? undefined,
    finishedAt: dto.finishedAt ?? undefined,
    durationMs: dto.durationMs,
    requestsSent: dto.requestsSent,
    findings: {
      critical: dto.findings?.critical ?? 0,
      high: dto.findings?.high ?? 0,
      medium: dto.findings?.medium ?? 0,
      low: dto.findings?.low ?? 0,
      info: dto.findings?.info ?? 0,
    },
    artifacts: [],
    engine: dto.engine,
    executionMode: dto.executionMode as VulnRevealerMode,
    isolationMode: dto.isolationMode as SecurityScan["isolationMode"],
    reportLanguage: (dto.reportLanguage as ReportLanguage) || "ar",
    baselineScanId: dto.baselineScanId ?? undefined,
    coverageSummary: dto.coverageSummary ?? undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

function mapFindingToVulnerability(dto: ApiFindingDto): Vulnerability {
  const sev = (dto.severity as Severity) || "medium";
  return {
    id: dto.id,
    key: dto.key,
    title: dto.title,
    description: dto.description,
    domain: (dto.domain as SecurityDomain) || "web",
    category: dto.category,
    severity: sev,
    riskLevel: sev === "critical" ? "critical" : sev === "high" ? "high" : sev === "medium" ? "moderate" : "low",
    status: (dto.status as IssueStatus) || "open",
    cvssScore: dto.cvssScore,
    cvssVector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N",
    epss: 0.1,
    cwe: dto.cwe || "CWE-000",
    cweTitle: dto.category,
    owasp: dto.owasp || "A05:2021",
    mitre: "T1190",
    projectId: dto.scanId,
    projectName: "VulnRevealer Scope",
    assetId: dto.scanId,
    assetName: dto.location,
    environment: "staging",
    location: dto.location,
    assignee: dto.assignee ?? undefined,
    reporter: dto.engine,
    firstSeenAt: dto.firstSeenAt,
    lastSeenAt: dto.lastSeenAt,
    resolvedAt: dto.resolvedAt ?? undefined,
    falsePositive: false,
    exploitMaturity: "unproven",
    evidenceIds: [],
    relatedIds: [],
    tags: [dto.engine, dto.ruleId],
    attackPath: [],
    references: [],
    history: [],
    remediation: {
      rootCause: dto.description,
      recommendedFix: dto.remediationSteps,
      manualSteps: dto.remediationSteps ? [dto.remediationSteps] : [],
      developerNotes: dto.evidenceSummary,
      verification: [
        {
          id: `${dto.id}-ver`,
          label: "Confirm closure via VulnRevealer post-fix re-scan",
          done: dto.verificationState === "passed",
        },
      ],
      effort: "low",
    },
    impact: {
      business: "Security posture exposure within authorized scope.",
      technical: dto.description,
      affectedUsers: 0,
      dataAtRisk: dto.domain,
      likelihood: "possible",
    },
    technicalDetails: dto.evidenceSummary || dto.description,
    engine: dto.engine,
    fingerprint: dto.fingerprint,
    scanId: dto.scanId,
    confidence: (dto.confidence as Vulnerability["confidence"]) || "medium",
    counterevidence: dto.counterevidence ?? undefined,
    verificationState: (dto.verificationState as VerificationState) || "unverified",
    lastVerifiedAt: dto.lastVerifiedAt ?? undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

function mapReport(dto: ApiSecurityReportDto): SecurityReportDefinition {
  return {
    id: dto.id,
    name: dto.name,
    kind: (dto.kind as SecurityReportDefinition["kind"]) || "technical",
    format: (dto.format as ExportFormat) || "html",
    period: { from: dto.createdAt, to: dto.updatedAt },
    status: (dto.status as SecurityReportDefinition["status"]) || "ready",
    sizeBytes: dto.sizeBytes,
    generatedBy: dto.generatedBy,
    language: (dto.language as ReportLanguage) || "ar",
    direction: dto.direction === "ltr" ? "ltr" : "rtl",
    scanId: dto.scanId ?? undefined,
    engine: dto.engine,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export const httpScanService: ScanService = {
  list: async (params = {}) => {
    const res = await httpFetch<Paginated<ApiSecurityScanDto>>(`/security/scans${toQueryString(params)}`);
    return { ...res, items: res.items.map(mapScan) };
  },
  getById: async (id) => mapScan(await httpFetch<ApiSecurityScanDto>(`/security/scans/${id}`)),
  queue: async () => (await httpFetch<ApiSecurityScanDto[]>("/security/scans/queue")).map(mapScan),
  logs: async (_scanId): Promise<ScanLogLine[]> => [],
  profiles: async () => httpFetch<ScanProfile[]>("/security/scans/profiles"),
  create: async (input) => {
    const targets =
      input.targetInputs && input.targetInputs.length > 0
        ? input.targetInputs
        : input.targetIds.map((id) => ({ label: id, type: "repository" as AssetType, identifier: id }));
    const created = await httpFetch<ApiSecurityScanDto>("/security/scans", {
      method: "POST",
      body: JSON.stringify({
        name: input.name,
        engine: input.engine ?? "vulnrevealer-deterministic",
        profile: input.profile,
        executionMode: input.executionMode ?? "hybrid-safe",
        isolationMode: input.isolationMode ?? "restricted-subprocess",
        reportLanguage: input.reportLanguage ?? "ar",
        domains: input.domains,
        targets,
        authorization: input.authorization,
      }),
    });
    return mapScan(created);
  },
  reverify: async (input) => {
    const created = await httpFetch<ApiSecurityScanDto>("/security/scans/reverify", {
      method: "POST",
      body: JSON.stringify({
        findingId: input.findingId,
        baselineScanId: input.baselineScanId,
        targetIdentifier: input.targetIdentifier,
        targetType: input.targetIdentifier?.startsWith("http") ? "url" : "repository",
        authorization: input.authorization,
        reportLanguage: input.reportLanguage ?? "ar",
      }),
    });
    return mapScan(created);
  },
  cancel: async (id) => {
    await httpFetch<void>(`/security/scans/${id}/cancel`, { method: "POST" });
  },
};

export const httpVulnerabilityService: VulnerabilityService = {
  list: async (params = {}) => {
    const res = await httpFetch<Paginated<ApiFindingDto>>(`/findings${toQueryString(params)}`);
    return { ...res, items: res.items.map(mapFindingToVulnerability) };
  },
  getById: async (id) => mapFindingToVulnerability(await httpFetch<ApiFindingDto>(`/findings/${id}`)),
  related: async () => [],
  bulkUpdateStatus: async (ids: ID[], status: IssueStatus) => {
    await Promise.all(
      ids.map((id) =>
        httpFetch(`/findings/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }),
      ),
    );
  },
  assign: async () => undefined,
  export: async (_params, format) => {
    const rep = await httpSecurityReportService.generate("technical", format, { language: "ar" });
    return httpSecurityReportService.download!(rep.id);
  },
  facets: async () => {
    const res = await httpFetch<{
      severities: { value: Severity; count: number }[];
      domains: { value: SecurityDomain; count: number }[];
      statuses: { value: IssueStatus; count: number }[];
    }>("/findings/facets");
    return { ...res, projects: [] };
  },
};

export const httpSecurityReportService: SecurityReportService = {
  list: async (params = {}) => {
    const res = await httpFetch<Paginated<ApiSecurityReportDto>>(`/reports${toQueryString(params)}`);
    return { ...res, items: res.items.map(mapReport) };
  },
  generate: async (kind, format, options) => {
    const created = await httpFetch<ApiSecurityReportDto>("/reports/generate", {
      method: "POST",
      body: JSON.stringify({
        kind,
        format,
        language: options?.language ?? "ar",
        scanId: options?.scanId,
        title: options?.title,
      }),
    });
    return mapReport(created);
  },
  download: async (id) => httpFetchBlob(`/reports/${id}/download`),
};
