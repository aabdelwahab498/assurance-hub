/**
 * TanStack Query options for the Security Operations Center.
 * Every option resolves a shared service contract — never a dataset import.
 */
import { queryOptions } from "@tanstack/react-query";
import type { ID, QueryParams } from "@/shared/types";
import type { ComplianceStandard, SecurityDomain } from "@/services/security/types";
import {
  apiSecurityService,
  assetService,
  attackSurfaceService,
  authenticationSecurityService,
  authorizationSecurityService,
  cloudSecurityService,
  complianceService,
  configurationService,
  containerSecurityService,
  dependencyService,
  evidenceService,
  exceptionService,
  networkSecurityService,
  policyService,
  remediationService,
  scanService,
  secretScannerService,
  securityDashboardService,
  securityReportService,
  vulnerabilityService,
  webSecurityService,
} from "@/services/security";

const key = (...parts: unknown[]) => ["security", ...parts];

export const securityOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({ queryKey: key("overview", range), queryFn: () => securityDashboardService.getOverview(range) });

export const assetsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("assets", params), queryFn: () => assetService.list(params) });

export const assetSummaryQuery = () =>
  queryOptions({ queryKey: key("assets", "summary"), queryFn: () => assetService.summaryByType() });

export const surfaceQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("surface", params), queryFn: () => attackSurfaceService.list(params) });

export const surfaceSummaryQuery = () =>
  queryOptions({ queryKey: key("surface", "summary"), queryFn: () => attackSurfaceService.summary() });

export const surfaceTimelineQuery = () =>
  queryOptions({ queryKey: key("surface", "timeline"), queryFn: () => attackSurfaceService.discoveryTimeline() });

export const scansQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("scans", params), queryFn: () => scanService.list(params) });

export const scanQueueQuery = () =>
  queryOptions({ queryKey: key("scans", "queue"), queryFn: () => scanService.queue() });

export const scanLogsQuery = (scanId: ID) =>
  queryOptions({ queryKey: key("scans", scanId, "logs"), queryFn: () => scanService.logs(scanId) });

export const scanProfilesQuery = () =>
  queryOptions({ queryKey: key("scans", "profiles"), queryFn: () => scanService.profiles() });

export const vulnerabilitiesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("vulns", params), queryFn: () => vulnerabilityService.list(params) });

export const vulnerabilityQuery = (id: ID) =>
  queryOptions({ queryKey: key("vulns", id), queryFn: () => vulnerabilityService.getById(id) });

export const relatedVulnerabilitiesQuery = (id: ID) =>
  queryOptions({ queryKey: key("vulns", id, "related"), queryFn: () => vulnerabilityService.related(id) });

export const vulnerabilityFacetsQuery = () =>
  queryOptions({ queryKey: key("vulns", "facets"), queryFn: () => vulnerabilityService.facets() });

const domainServices = {
  web: webSecurityService,
  api: apiSecurityService,
  authentication: authenticationSecurityService,
  authorization: authorizationSecurityService,
  dependency: dependencyService,
  secrets: secretScannerService,
  configuration: configurationService,
  cloud: cloudSecurityService,
  container: containerSecurityService,
  network: networkSecurityService,
} as const;

export const domainChecksQuery = (domain: SecurityDomain) =>
  queryOptions({ queryKey: key("domain", domain, "checks"), queryFn: () => domainServices[domain].checks() });

export const domainFindingsQuery = (domain: SecurityDomain, params: QueryParams) =>
  queryOptions({
    queryKey: key("domain", domain, "findings", params),
    queryFn: () => domainServices[domain].findings(params),
  });

export const domainCoverageQuery = (domain: SecurityDomain) =>
  queryOptions({ queryKey: key("domain", domain, "coverage"), queryFn: () => domainServices[domain].coverage() });

export const apiSpecsQuery = () =>
  queryOptions({ queryKey: key("api", "specs"), queryFn: () => apiSecurityService.specs() });

export const dependencyPackagesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("deps", params), queryFn: () => dependencyService.packages(params) });

export const licenseSummaryQuery = () =>
  queryOptions({ queryKey: key("deps", "licenses"), queryFn: () => dependencyService.licenseSummary() });

export const secretsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("secrets", params), queryFn: () => secretScannerService.secrets(params) });

export const configurationChecksQuery = (target?: string) =>
  queryOptions({ queryKey: key("config", target ?? "all"), queryFn: () => configurationService.configurationChecks(target) });

export const configurationTargetsQuery = () =>
  queryOptions({ queryKey: key("config", "targets"), queryFn: () => configurationService.targets() });

export const cloudResourcesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("cloud", params), queryFn: () => cloudSecurityService.resources(params) });

export const cloudProviderSummaryQuery = () =>
  queryOptions({ queryKey: key("cloud", "summary"), queryFn: () => cloudSecurityService.providerSummary() });

export const containerImagesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("containers", params), queryFn: () => containerSecurityService.images(params) });

export const containerSummaryQuery = () =>
  queryOptions({ queryKey: key("containers", "summary"), queryFn: () => containerSecurityService.surfaceSummary() });

export const frameworksQuery = () =>
  queryOptions({ queryKey: key("compliance", "frameworks"), queryFn: () => complianceService.frameworks() });

export const controlsQuery = (frameworkId: ID) =>
  queryOptions({ queryKey: key("compliance", frameworkId), queryFn: () => complianceService.controls(frameworkId) });

export const mappingQuery = (standard: ComplianceStandard) =>
  queryOptions({ queryKey: key("compliance", "mapping", standard), queryFn: () => complianceService.mapping(standard) });

export const evidenceQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("evidence", params), queryFn: () => evidenceService.list(params) });

export const findingEvidenceQuery = (findingId: ID) =>
  queryOptions({ queryKey: key("evidence", "finding", findingId), queryFn: () => evidenceService.forFinding(findingId) });

export const remediationQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("remediation", params), queryFn: () => remediationService.list(params) });

export const exceptionsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("exceptions", params), queryFn: () => exceptionService.list(params) });

export const policiesQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("policies", params), queryFn: () => policyService.list(params) });

export const riskMatrixQuery = () =>
  queryOptions({ queryKey: key("policies", "risk-matrix"), queryFn: () => policyService.riskMatrix() });

export const severityRulesQuery = () =>
  queryOptions({ queryKey: key("policies", "severity-rules"), queryFn: () => policyService.severityRules() });

export const securityReportsQuery = (params: QueryParams) =>
  queryOptions({ queryKey: key("reports", params), queryFn: () => securityReportService.list(params) });

export const configurationChecksForTargetQuery = (target?: string) => configurationChecksQuery(target);
