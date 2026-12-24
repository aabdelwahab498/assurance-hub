/**
 * Security Operations Center — local service adapters.
 *
 * Each adapter satisfies a contract from `./types` and resolves it through the
 * shared `request()` transport. When the ASP.NET Core API lands, replace the
 * resolver bodies with fetch calls — no feature module changes.
 */
import { isHttpAdapterEnabled, paginate, request } from "../http";
import { httpScanService, httpSecurityReportService, httpVulnerabilityService } from "./http";
import { registerServices } from "@/shared/services";
import type { ExportFormat, IssueStatus, ReportLanguage, Severity } from "@/shared/enums";
import type { ID, Paginated, QueryParams } from "@/shared/types";
import * as db from "./dataset";
import type {
  ApiSecurityService,
  AssetService,
  AttackSurfaceService,
  AuthenticationSecurityService,
  AuthorizationSecurityService,
  CloudSecurityService,
  ComplianceService,
  ConfigurationService,
  ContainerSecurityService,
  DependencySecurityService,
  EvidenceService,
  ExceptionService,
  NetworkSecurityService,
  PolicyService,
  RemediationService,
  ScanService,
  SecretScannerService,
  SecurityDashboardService,
  SecurityDomain,
  SecurityReportService,
  Vulnerability,
  VulnerabilityService,
  WebSecurityService,
} from "./types";

/* ------------------------------------------------------------- utilities */

function textOf(value: unknown): string {
  if (Array.isArray(value)) return value.join(" ");
  if (value && typeof value === "object") return "";
  return String(value ?? "");
}

export function applyQuery<T extends object>(
  items: T[],
  params: QueryParams = {},
  searchKeys: (keyof T)[] = [],
  filterKeys: (keyof T)[] = [],
) {
  let out = [...items];
  const q = params.search?.trim().toLowerCase();
  if (q) {
    out = out.filter((item) =>
      searchKeys
        .map((k) => textOf(item[k]))
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  for (const key of filterKeys) {
    const raw = params.filters?.[key as string];
    if (raw === undefined || raw === "" || raw === "all") continue;
    const allowed = (Array.isArray(raw) ? raw : [raw]).map(String);
    out = out.filter((item) => allowed.includes(textOf(item[key])));
  }
  if (params.sortBy) {
    const dir = params.sortDir === "desc" ? -1 : 1;
    const key = params.sortBy as keyof T;
    out.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return textOf(av).localeCompare(textOf(bv)) * dir;
    });
  }
  return out;
}

function page<T>(items: T[], params: QueryParams = {}): Paginated<T> {
  return paginate(items, params.page ?? 1, params.pageSize ?? 25);
}

function csvSafe(value: unknown): string {
  const raw = textOf(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return new Blob([""], { type: "text/csv;charset=utf-8" });
  const header = Object.keys(rows[0]);
  const body = rows
    .map((r) => header.map((h) => csvSafe(r[h])).join(","))
    .join("\n");
  return new Blob([`${header.join(",")}\n${body}`], { type: "text/csv;charset=utf-8" });
}

function buildLocalVulnRevealerReportBlob(
  title: string,
  format: ExportFormat,
  language: ReportLanguage = "ar",
): Blob {
  const isAr = language === "ar";
  const rows = db.vulnerabilities.slice(0, 12);
  if (format === "json") {
    return new Blob(
      [JSON.stringify({ title, engine: "VulnRevealer", language, direction: isAr ? "rtl" : "ltr", findings: rows }, null, 2)],
      { type: "application/json;charset=utf-8" },
    );
  }
  if (format === "sarif") {
    const sarif = {
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      version: "2.1.0",
      runs: [
        {
          tool: { driver: { name: "VulnRevealer", version: "1.0.0", rules: [] } },
          results: rows.map((v) => ({
            ruleId: v.cwe || v.key,
            level: v.severity === "critical" || v.severity === "high" ? "error" : "warning",
            message: { text: v.title },
          })),
        },
      ],
    };
    return new Blob([JSON.stringify(sarif, null, 2)], { type: "application/sarif+json;charset=utf-8" });
  }
  if (format === "markdown") {
    const heading = isAr ? `# ${title}\n\n- **المحرك:** VulnRevealer\n\n## جدول النتائج\n\n| المعرّف | العنوان | الخطورة | الموقع |\n|---|---|---|---|` : `# ${title}\n\n- **Engine:** VulnRevealer\n\n## Findings\n\n| Key | Title | Severity | Location |\n|---|---|---|---|`;
    const body = rows.map((v) => `| ${v.key} | ${v.title} | ${v.severity} | \`${v.location}\` |`).join("\n");
    return new Blob([`${heading}\n${body}\n`], { type: "text/markdown;charset=utf-8" });
  }
  if (format === "html") {
    const html = `<!DOCTYPE html><html lang="${isAr ? "ar" : "en"}" dir="${isAr ? "rtl" : "ltr"}"><head><meta charset="utf-8" /><title>${title}</title><style>body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;max-width:960px;margin:24px auto;line-height:1.7}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:8px;text-align:start}</style></head><body><h1>${title}</h1><p>${isAr ? "المحرك: VulnRevealer — الملخص التنفيذي" : "Engine: VulnRevealer — Executive Summary"}</p><table><thead><tr><th>${isAr ? "المعرّف" : "Key"}</th><th>${isAr ? "العنوان" : "Title"}</th><th>${isAr ? "الخطورة" : "Severity"}</th><th>${isAr ? "الموقع" : "Location"}</th></tr></thead><tbody>${rows.map((v) => `<tr><td>${v.key}</td><td>${v.title}</td><td>${v.severity}</td><td>${v.location}</td></tr>`).join("")}</tbody></table></body></html>`;
    return new Blob([html], { type: "text/html;charset=utf-8" });
  }
  return toCsv(
    rows.map((v) => ({
      key: v.key,
      title: v.title,
      severity: v.severity,
      cwe: v.cwe,
      location: v.location,
      status: v.status,
    })),
  );
}

const vulnSearchKeys: (keyof Vulnerability)[] = [
  "key",
  "title",
  "description",
  "cwe",
  "owasp",
  "location",
  "assetName",
  "projectName",
  "category",
  "tags",
];

const vulnFilterKeys: (keyof Vulnerability)[] = [
  "severity",
  "status",
  "domain",
  "projectName",
  "environment",
  "category",
  "assignee",
  "exploitMaturity",
];

function queryVulns(params: QueryParams = {}, domain?: SecurityDomain) {
  const base = domain ? db.vulnerabilities.filter((v) => v.domain === domain) : db.vulnerabilities;
  return applyQuery(base, params, vulnSearchKeys, vulnFilterKeys);
}

/* ------------------------------------------------------------- dashboard */

export const securityDashboardService: SecurityDashboardService = {
  getOverview: (range = "30d") =>
    request(`/security/overview?range=${range}`, () => {
      const points = range === "7d" ? 7 : range === "90d" ? 30 : 30;
      const open = db.vulnerabilities.filter((v) => v.status !== "resolved" && v.status !== "ignored");
      const count = (s: Severity) => open.filter((v) => v.severity === s).length;
      const riskScore = Math.min(
        100,
        Math.round(count("critical") * 9 + count("high") * 4 + count("medium") * 1.5 + count("low") * 0.4),
      );
      const resolved = db.vulnerabilities.filter((v) => v.status === "resolved");
      return {
        metrics: [
          { id: "risk", label: "Security risk score", value: riskScore, unit: "score", delta: 4.1, trend: "down", intent: "warning", helpText: "Weighted by severity and exposure" },
          { id: "critical", label: "Critical findings", value: count("critical"), unit: "count", delta: 1, trend: "down", intent: "danger" },
          { id: "high", label: "High findings", value: count("high"), unit: "count", delta: 2, trend: "up", intent: "danger" },
          { id: "medium", label: "Medium findings", value: count("medium"), unit: "count", delta: 3, trend: "flat", intent: "warning" },
          { id: "low", label: "Low findings", value: count("low"), unit: "count", delta: 5, trend: "down", intent: "default" },
          { id: "assets", label: "Monitored assets", value: db.assets.length, unit: "count", delta: 2, trend: "up", intent: "default" },
          { id: "scans", label: "Scans (30 days)", value: db.scans.length, unit: "count", delta: 3, trend: "up", intent: "default" },
          { id: "mttr", label: "Mean time to remediate", value: 6.4, unit: "count", delta: 12.5, trend: "down", intent: "success", helpText: "Days, rolling 30-day window" },
          { id: "resolved", label: "Resolved this period", value: resolved.length, unit: "count", delta: 8.2, trend: "up", intent: "success" },
          { id: "exceptions", label: "Active exceptions", value: db.exceptions.filter((e) => e.status === "approved").length, unit: "count", delta: 1, trend: "flat", intent: "warning" },
          { id: "compliance", label: "Compliance coverage", value: Math.round(db.complianceFrameworks.reduce((a, f) => a + f.coverage, 0) / db.complianceFrameworks.length), unit: "percent", delta: 2.4, trend: "up", intent: "success" },
          { id: "sla", label: "SLA breaches", value: db.remediationTasks.filter((t) => t.slaBreached).length, unit: "count", delta: 1, trend: "up", intent: "danger" },
        ],
        riskTrend: db.riskTrend.slice(-points),
        owaspCategories: db.owaspBreakdown,
        cvssDistribution: db.cvssDistribution,
        topVulnerableProjects: db.securityProjects
          .map((p) => {
            const items = db.vulnerabilities.filter((v) => v.projectId === p.id);
            const findings = { critical: 0, high: 0, medium: 0, low: 0, info: 0 } as Record<Severity, number>;
            items.forEach((v) => {
              findings[v.severity] += 1;
            });
            return {
              projectId: p.id,
              projectName: p.name,
              score: findings.critical * 25 + findings.high * 10 + findings.medium * 3 + findings.low,
              findings,
            };
          })
          .sort((a, b) => b.score - a.score),
        timeline: db.vulnerabilities.slice(0, 8).map((v) => ({
          id: v.id,
          title: v.title,
          detail: `${v.key} · ${v.assetName} · CVSS ${v.cvssScore}`,
          at: v.lastSeenAt,
          severity: v.severity,
        })),
        activities: db.securityActivities,
        lastScanAt: db.scans[0].updatedAt,
      };
    }),
};

/* ----------------------------------------------------------------- assets */

export const assetService: AssetService = {
  list: (params = {}) =>
    request("/security/assets", () =>
      page(
        applyQuery(db.assets, params, ["name", "identifier", "projectName", "owner", "team", "technologies", "tags"], [
          "type",
          "environment",
          "exposure",
          "riskLevel",
          "status",
          "projectName",
        ]),
        params,
      ),
    ),
  getById: (id) =>
    request(`/security/assets/${id}`, () => {
      const found = db.assets.find((a) => a.id === id);
      if (!found) throw new Error(`Asset ${id} not found`);
      return found;
    }),
  summaryByType: () =>
    request("/security/assets/summary", () => {
      const map = new Map<string, { count: number; atRisk: number }>();
      db.assets.forEach((a) => {
        const entry = map.get(a.type) ?? { count: 0, atRisk: 0 };
        entry.count += 1;
        if (a.riskLevel === "critical" || a.riskLevel === "high") entry.atRisk += 1;
        map.set(a.type, entry);
      });
      return [...map.entries()].map(([type, v]) => ({ type: type as never, ...v }));
    }),
  export: (params, format) =>
    request("/security/assets/export", () => {
      const rows = applyQuery(db.assets, params, ["name"]).map((a) => ({
        name: a.name,
        type: a.type,
        environment: a.environment,
        exposure: a.exposure,
        riskLevel: a.riskLevel,
        riskScore: a.riskScore,
        owner: a.owner,
      }));
      return format === "json"
        ? new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })
        : toCsv(rows);
    }),
};

/* --------------------------------------------------------- attack surface */

export const attackSurfaceService: AttackSurfaceService = {
  list: (params = {}) =>
    request("/security/attack-surface", () =>
      page(applyQuery(db.surfaceEntries, params, ["value", "detail", "assetName"], ["kind", "exposure", "riskLevel", "status", "source"]), params),
    ),
  summary: () =>
    request("/security/attack-surface/summary", () => {
      const map = new Map<string, { count: number; exposedCount: number }>();
      db.surfaceEntries.forEach((e) => {
        const entry = map.get(e.kind) ?? { count: 0, exposedCount: 0 };
        entry.count += 1;
        if (e.exposure === "public") entry.exposedCount += 1;
        map.set(e.kind, entry);
      });
      return [...map.entries()].map(([kind, v]) => ({ kind: kind as never, ...v }));
    }),
  discoveryTimeline: () => request("/security/attack-surface/timeline", () => db.discoveryTimeline),
};

/* ------------------------------------------------------------------ scans */

const localScanService: ScanService = {
  list: (params = {}) =>
    request("/security/scans", () =>
      page(applyQuery(db.scans, params, ["name", "triggeredBy", "currentPhase"], ["status", "profile"]), params),
    ),
  getById: (id) =>
    request(`/security/scans/${id}`, () => {
      const found = db.scans.find((s) => s.id === id);
      if (!found) throw new Error(`Scan ${id} not found`);
      return found;
    }),
  queue: () => request("/security/scans/queue", () => db.scans.filter((s) => s.status === "queued" || s.status === "running")),
  logs: (scanId) => request(`/security/scans/${scanId}/logs`, () => db.scanLogs[scanId] ?? []),
  profiles: () => request("/security/scans/profiles", () => db.scanProfiles),
  create: (input) =>
    request("/security/scans", () => {
      const now = new Date().toISOString();
      const created = {
        ...db.scans[0],
        id: `scn-vr-${Date.now()}`,
        name: input.name,
        profile: input.profile,
        engines: [input.engine ?? "VulnRevealer (Deterministic)"],
        domains: input.domains,
        targets:
          input.targetInputs?.map((t, i) => ({
            assetId: `target-${i}-${Date.now()}`,
            assetName: t.label || t.identifier,
            type: t.type,
          })) ?? db.scans[0].targets,
        status: "queued" as const,
        progress: 0,
        currentPhase: "Queued for VulnRevealer isolated worker",
        engine: input.engine ?? "vulnrevealer-deterministic",
        executionMode: input.executionMode ?? "hybrid-safe",
        isolationMode: input.isolationMode ?? "restricted-subprocess",
        reportLanguage: input.reportLanguage ?? "ar",
        authorization: input.authorization,
        createdAt: now,
        updatedAt: now,
      };
      db.scans.unshift(created);
      return created;
    }),
  reverify: (input) =>
    request("/security/scans/reverify", () => {
      const now = new Date().toISOString();
      const created = {
        ...db.scans[0],
        id: `scn-vr-reverify-${Date.now()}`,
        name: `VulnRevealer Re-scan (${input.findingId})`,
        profile: "custom" as const,
        engines: ["VulnRevealer (Re-verification)"],
        domains: ["web", "api", "configuration", "secrets"] as SecurityDomain[],
        status: "queued" as const,
        progress: 0,
        currentPhase: "Queued post-fix re-verification",
        engine: "vulnrevealer-deterministic",
        executionMode: "reverify" as const,
        isolationMode: "restricted-subprocess" as const,
        reportLanguage: input.reportLanguage ?? "ar",
        baselineScanId: input.baselineScanId,
        authorization: input.authorization,
        createdAt: now,
        updatedAt: now,
      };
      db.scans.unshift(created);
      return created;
    }),
  cancel: (id) =>
    request(`/security/scans/${id}/cancel`, () => {
      const found = db.scans.find((s) => s.id === id);
      if (found) {
        found.status = "cancelled";
        found.currentPhase = "Cancelled by operator";
      }
      return undefined;
    }),
};

export const scanService: ScanService = {
  list: (params) => (isHttpAdapterEnabled("SECURITY") ? httpScanService.list(params) : localScanService.list(params)),
  getById: (id) => (isHttpAdapterEnabled("SECURITY") ? httpScanService.getById(id) : localScanService.getById(id)),
  queue: () => (isHttpAdapterEnabled("SECURITY") ? httpScanService.queue() : localScanService.queue()),
  logs: (scanId) => (isHttpAdapterEnabled("SECURITY") ? httpScanService.logs(scanId) : localScanService.logs(scanId)),
  profiles: () => (isHttpAdapterEnabled("SECURITY") ? httpScanService.profiles() : localScanService.profiles()),
  create: (input) => (isHttpAdapterEnabled("SECURITY") ? httpScanService.create(input) : localScanService.create(input)),
  reverify: (input) =>
    isHttpAdapterEnabled("SECURITY") ? httpScanService.reverify!(input) : localScanService.reverify!(input),
  cancel: (id) => (isHttpAdapterEnabled("SECURITY") ? httpScanService.cancel(id) : localScanService.cancel(id)),
};

/* ------------------------------------------------- domain security modules */

function domainAdapter(domain: SecurityDomain) {
  return {
    domain,
    checks: () => request(`/security/${domain}/checks`, () => db.securityChecks.filter((c) => c.domain === domain)),
    findings: (params: QueryParams = {}) =>
      request(`/security/${domain}/findings`, () => page(queryVulns(params, domain), params)),
    coverage: () =>
      request(`/security/${domain}/coverage`, () =>
        db.securityChecks
          .filter((c) => c.domain === domain)
          .map((c) => ({ label: c.code, value: c.coverage })),
      ),
  };
}

export const webSecurityService: WebSecurityService = {
  ...domainAdapter("web"),
  owaspBreakdown: () => request("/security/web/owasp", () => db.owaspBreakdown),
};

export const apiSecurityService: ApiSecurityService = {
  ...domainAdapter("api"),
  specs: () => request("/security/api/specs", () => db.apiSpecs),
};

export const authenticationSecurityService: AuthenticationSecurityService = domainAdapter("authentication");
export const authorizationSecurityService: AuthorizationSecurityService = domainAdapter("authorization");
export const networkSecurityService: NetworkSecurityService = domainAdapter("network");

export const dependencyService: DependencySecurityService = {
  ...domainAdapter("dependency"),
  packages: (params = {}) =>
    request("/security/dependencies/packages", () =>
      page(applyQuery(db.dependencyPackages, params, ["name", "license", "projectName"], ["ecosystem", "licenseRisk", "projectName"]), params),
    ),
  licenseSummary: () =>
    request("/security/dependencies/licenses", () => {
      const map = new Map<string, { count: number; risk: (typeof db.dependencyPackages)[number]["licenseRisk"] }>();
      db.dependencyPackages.forEach((p) => {
        const entry = map.get(p.license) ?? { count: 0, risk: p.licenseRisk };
        entry.count += 1;
        map.set(p.license, entry);
      });
      return [...map.entries()].map(([license, v]) => ({ license, ...v }));
    }),
};

export const secretScannerService: SecretScannerService = {
  ...domainAdapter("secrets"),
  secrets: (params = {}) =>
    request("/security/secrets", () =>
      page(applyQuery(db.secretFindings, params, ["detector", "filePath", "repository", "author"], ["kind", "severity", "status"]), params),
    ),
};

export const configurationService: ConfigurationService = {
  ...domainAdapter("configuration"),
  configurationChecks: (target) =>
    request("/security/configuration/checks", () =>
      target ? db.configurationChecks.filter((c) => c.target === target) : db.configurationChecks,
    ),
  targets: () => request("/security/configuration/targets", () => [...new Set(db.configurationChecks.map((c) => c.target))]),
};

export const cloudSecurityService: CloudSecurityService = {
  ...domainAdapter("cloud"),
  resources: (params = {}) =>
    request("/security/cloud/resources", () =>
      page(applyQuery(db.cloudFindings, params, ["resourceName", "title", "accountLabel", "region"], ["provider", "service", "severity", "status"]), params),
    ),
  providerSummary: () =>
    request("/security/cloud/summary", () =>
      (["aws", "azure", "gcp"] as const).map((provider) => {
        const items = db.cloudFindings.filter((c) => c.provider === provider);
        const findings = { critical: 0, high: 0, medium: 0, low: 0, info: 0 } as Record<Severity, number>;
        items.forEach((c) => {
          findings[c.severity] += 1;
        });
        return { provider, accounts: new Set(items.map((i) => i.accountLabel)).size, findings };
      }),
    ),
};

export const containerSecurityService: ContainerSecurityService = {
  ...domainAdapter("container"),
  images: (params = {}) =>
    request("/security/containers/images", () =>
      page(applyQuery(db.containerFindings, params, ["imageName", "title", "baseImage", "registry"], ["surface", "severity", "status"]), params),
    ),
  surfaceSummary: () =>
    request("/security/containers/summary", () =>
      (["docker", "image", "compose", "kubernetes", "helm", "registry"] as const).map((surface) => {
        const items = db.containerFindings.filter((c) => c.surface === surface);
        return { surface, count: items.length, critical: items.filter((i) => i.severity === "critical").length };
      }),
    ),
};

/* ------------------------------------------------------------- compliance */

export const complianceService: ComplianceService = {
  frameworks: () => request("/security/compliance/frameworks", () => db.complianceFrameworks),
  controls: (frameworkId) =>
    request(`/security/compliance/${frameworkId}/controls`, () =>
      db.complianceControls.filter((c) => c.frameworkId === frameworkId),
    ),
  mapping: (standard) =>
    request(`/security/compliance/mapping/${standard}`, () => {
      if (standard === "cwe") {
        const map = new Map<string, { label: string; findings: number }>();
        db.vulnerabilities.forEach((v) => {
          const entry = map.get(v.cwe) ?? { label: v.cweTitle, findings: 0 };
          entry.findings += 1;
          map.set(v.cwe, entry);
        });
        return [...map.entries()].map(([code, v]) => ({ code, ...v })).sort((a, b) => b.findings - a.findings);
      }
      if (standard === "mitre") {
        const map = new Map<string, number>();
        db.vulnerabilities.forEach((v) => map.set(v.mitre, (map.get(v.mitre) ?? 0) + 1));
        return [...map.entries()].map(([code, findings]) => ({ code, label: `ATT&CK ${code}`, findings }));
      }
      return db.owaspBreakdown.map((o) => ({ code: o.category, label: o.label, findings: o.count }));
    }),
};

/* ---------------------------------------------------------- vulnerabilities */

const localVulnerabilityService: VulnerabilityService = {
  list: (params = {}) => request("/security/vulnerabilities", () => page(queryVulns(params), params)),
  getById: (id) =>
    request(`/security/vulnerabilities/${id}`, () => {
      const found = db.vulnerabilities.find((v) => v.id === id || v.key === id);
      if (!found) throw new Error(`Vulnerability ${id} not found`);
      return found;
    }),
  related: (id) =>
    request(`/security/vulnerabilities/${id}/related`, () => {
      const found = db.vulnerabilities.find((v) => v.id === id);
      return db.vulnerabilities.filter((v) => found?.relatedIds.includes(v.id));
    }),
  bulkUpdateStatus: (ids: ID[], status: IssueStatus) =>
    request("/security/vulnerabilities/status", () => {
      const now = new Date().toISOString();
      db.vulnerabilities.forEach((v) => {
        if (ids.includes(v.id)) {
          v.status = status;
          v.updatedAt = now;
        }
      });
      return undefined;
    }),
  assign: (ids: ID[], assignee: string) =>
    request("/security/vulnerabilities/assign", () => {
      db.vulnerabilities.forEach((v) => {
        if (ids.includes(v.id)) v.assignee = assignee;
      });
      return undefined;
    }),
  export: (params, format: ExportFormat) =>
    request("/security/vulnerabilities/export", () => {
      const rows = queryVulns(params).map((v) => ({
        key: v.key,
        title: v.title,
        severity: v.severity,
        cvss: v.cvssScore,
        cwe: v.cwe,
        owasp: v.owasp,
        status: v.status,
        project: v.projectName,
        asset: v.assetName,
        location: v.location,
      }));
      return format === "json"
        ? new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" })
        : toCsv(rows);
    }),
  facets: () =>
    request("/security/vulnerabilities/facets", () => {
      const tally = <T extends string>(fn: (v: Vulnerability) => T) => {
        const map = new Map<T, number>();
        db.vulnerabilities.forEach((v) => map.set(fn(v), (map.get(fn(v)) ?? 0) + 1));
        return [...map.entries()].map(([value, count]) => ({ value, count }));
      };
      return {
        severities: tally((v) => v.severity),
        domains: tally((v) => v.domain),
        projects: tally((v) => v.projectName),
        statuses: tally((v) => v.status),
      };
    }),
};

export const vulnerabilityService: VulnerabilityService = {
  list: (params) =>
    isHttpAdapterEnabled("SECURITY") ? httpVulnerabilityService.list(params) : localVulnerabilityService.list(params),
  getById: (id) =>
    isHttpAdapterEnabled("SECURITY") ? httpVulnerabilityService.getById(id) : localVulnerabilityService.getById(id),
  related: (id) =>
    isHttpAdapterEnabled("SECURITY") ? httpVulnerabilityService.related(id) : localVulnerabilityService.related(id),
  bulkUpdateStatus: (ids, status) =>
    isHttpAdapterEnabled("SECURITY")
      ? httpVulnerabilityService.bulkUpdateStatus(ids, status)
      : localVulnerabilityService.bulkUpdateStatus(ids, status),
  assign: (ids, assignee) =>
    isHttpAdapterEnabled("SECURITY")
      ? httpVulnerabilityService.assign(ids, assignee)
      : localVulnerabilityService.assign(ids, assignee),
  export: (params, format) =>
    isHttpAdapterEnabled("SECURITY")
      ? httpVulnerabilityService.export(params, format)
      : localVulnerabilityService.export(params, format),
  facets: () =>
    isHttpAdapterEnabled("SECURITY") ? httpVulnerabilityService.facets() : localVulnerabilityService.facets(),
};

/* --------------------------------------------------------------- evidence */

export const evidenceService: EvidenceService = {
  list: (params = {}) =>
    request("/security/evidence", () =>
      page(applyQuery(db.evidence, params, ["title", "findingKey", "content"], ["kind", "findingKey"]), params),
    ),
  forFinding: (findingId) =>
    request(`/security/evidence/finding/${findingId}`, () => db.evidence.filter((e) => e.findingId === findingId)),
  getById: (id) =>
    request(`/security/evidence/${id}`, () => {
      const found = db.evidence.find((e) => e.id === id);
      if (!found) throw new Error(`Evidence ${id} not found`);
      return found;
    }),
};

/* ------------------------------------------------------------ remediation */

export const remediationService: RemediationService = {
  list: (params = {}) =>
    request("/security/remediation", () =>
      page(applyQuery(db.remediationTasks, params, ["title", "findingKey", "assignee"], ["severity", "status", "effort", "assignee"]), params),
    ),
  getByFinding: (findingId) =>
    request(`/security/remediation/finding/${findingId}`, () => db.remediationTasks.find((t) => t.findingId === findingId)),
  toggleChecklistItem: (taskId, itemId, done) =>
    request(`/security/remediation/${taskId}/checklist`, () => {
      const task = db.remediationTasks.find((t) => t.id === taskId)!;
      const next = {
        ...task,
        checklist: task.checklist.map((c) => (c.id === itemId ? { ...c, done } : c)),
      };
      next.progress = Math.round((next.checklist.filter((c) => c.done).length / next.checklist.length) * 100);
      return next;
    }),
  updateStatus: (taskId, status) =>
    request(`/security/remediation/${taskId}/status`, () => ({
      ...db.remediationTasks.find((t) => t.id === taskId)!,
      status,
    })),
};

/* -------------------------------------------------------------- exceptions */

export const exceptionService: ExceptionService = {
  list: (params = {}) =>
    request("/security/exceptions", () =>
      page(applyQuery(db.exceptions, params, ["title", "findingKey", "reason", "requestedBy"], ["status", "severity"]), params),
    ),
  create: (input) =>
    request("/security/exceptions", () => ({
      ...db.exceptions[0],
      ...input,
      id: `exc-new-${Date.now()}`,
      status: "pending" as const,
      auditTrail: [],
    })),
  decide: (id, status, note) =>
    request(`/security/exceptions/${id}`, () => {
      const found = db.exceptions.find((e) => e.id === id)!;
      return {
        ...found,
        status,
        auditTrail: [
          ...found.auditTrail,
          { id: `${id}-decision`, at: new Date().toISOString(), actor: "Current user", action: status, detail: note },
        ],
      };
    }),
};

/* ---------------------------------------------------------------- policies */

export const policyService: PolicyService = {
  list: (params = {}) =>
    request("/security/policies", () =>
      page(applyQuery(db.policies, params, ["name", "description"], ["domain", "enforcement", "severity"]), params),
    ),
  toggle: (id, enabled) =>
    request(`/security/policies/${id}`, () => ({ ...db.policies.find((p) => p.id === id)!, enabled })),
  riskMatrix: () => request("/security/policies/risk-matrix", () => db.riskMatrix),
  severityRules: () => request("/security/policies/severity-rules", () => db.severityRules),
};

/* ----------------------------------------------------------------- reports */

const localSecurityReportService: SecurityReportService = {
  list: (params = {}) =>
    request("/security/reports", () =>
      page(applyQuery(db.securityReports, params, ["name", "generatedBy"], ["kind", "format", "status"]), params),
    ),
  generate: (kind, format, options) =>
    request("/security/reports", () => {
      const language: ReportLanguage = options?.language ?? "ar";
      const now = new Date().toISOString();
      const title =
        options?.title ??
        (language === "ar"
          ? `تقرير VulnRevealer (${kind}) — ${now.slice(0, 10)}`
          : `VulnRevealer ${kind} report — ${now.slice(0, 10)}`);
      const blob = buildLocalVulnRevealerReportBlob(title, format, language);
      const created = {
        ...db.securityReports[0],
        id: `rep-vr-${Date.now()}`,
        name: title,
        kind,
        format,
        status: "ready" as const,
        sizeBytes: blob.size,
        language,
        direction: language === "ar" ? ("rtl" as const) : ("ltr" as const),
        scanId: options?.scanId,
        engine: "vulnrevealer-deterministic",
        updatedAt: now,
        createdAt: now,
      };
      db.securityReports.unshift(created);
      return created;
    }),
  download: (id) =>
    request(`/security/reports/${id}/download`, () => {
      const found = db.securityReports.find((r) => r.id === id);
      if (!found) throw new Error(`Report ${id} not found`);
      return buildLocalVulnRevealerReportBlob(found.name, found.format, found.language ?? "ar");
    }),
};

export const securityReportService: SecurityReportService = {
  list: (params) =>
    isHttpAdapterEnabled("SECURITY") ? httpSecurityReportService.list(params) : localSecurityReportService.list(params),
  generate: (kind, format, options) =>
    isHttpAdapterEnabled("SECURITY")
      ? httpSecurityReportService.generate(kind, format, options)
      : localSecurityReportService.generate(kind, format, options),
  download: (id) =>
    isHttpAdapterEnabled("SECURITY")
      ? httpSecurityReportService.download!(id)
      : localSecurityReportService.download!(id),
};

/* ----------------------------------------------------- registry bootstrap */

export const securityServices = {
  securityDashboardService,
  assetService,
  attackSurfaceService,
  scanService,
  webSecurityService,
  apiSecurityService,
  authenticationSecurityService,
  authorizationSecurityService,
  networkSecurityService,
  dependencyService,
  secretScannerService,
  configurationService,
  cloudSecurityService,
  containerSecurityService,
  complianceService,
  vulnerabilityService,
  evidenceService,
  remediationService,
  exceptionService,
  policyService,
  securityReportService,
};

registerServices(securityServices);

export * from "./types";
