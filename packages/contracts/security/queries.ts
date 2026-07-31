/** Security module — read-side queries. */
import type { ID, Query, QueryParams } from "../common";
import type { ComplianceStandard, SecurityDomain } from "./enums";

export type GetSecurityOverviewQuery = Query<"security.overview.get", { range?: "7d" | "30d" | "90d" }>;
export type ListAssetsQuery = Query<"security.assets.list", { params?: QueryParams }>;
export type GetAssetByIdQuery = Query<"security.assets.getById", { id: ID }>;
export type ListAttackSurfaceQuery = Query<"security.attackSurface.list", { params?: QueryParams }>;
export type ListScansQuery = Query<"security.scans.list", { params?: QueryParams }>;
export type GetScanByIdQuery = Query<"security.scans.getById", { id: ID }>;
export type ListVulnerabilitiesQuery = Query<"security.vulnerabilities.list", { params?: QueryParams }>;
export type GetVulnerabilityByIdQuery = Query<"security.vulnerabilities.getById", { id: ID }>;
export type ListEvidenceQuery = Query<"security.evidence.list", { params?: QueryParams }>;
export type ListRemediationTasksQuery = Query<"security.remediation.list", { params?: QueryParams }>;
export type ListSecurityExceptionsQuery = Query<"security.exceptions.list", { params?: QueryParams }>;
export type ListSecurityPoliciesQuery = Query<"security.policies.list", { params?: QueryParams }>;
export type GetComplianceMappingQuery = Query<"security.compliance.mapping", { standard: ComplianceStandard }>;
export type ListDomainFindingsQuery = Query<
  "security.domain.findings",
  { domain: SecurityDomain; params?: QueryParams }
>;

export type SecurityQuery =
  | GetSecurityOverviewQuery
  | ListAssetsQuery
  | GetAssetByIdQuery
  | ListAttackSurfaceQuery
  | ListScansQuery
  | GetScanByIdQuery
  | ListVulnerabilitiesQuery
  | GetVulnerabilityByIdQuery
  | ListEvidenceQuery
  | ListRemediationTasksQuery
  | ListSecurityExceptionsQuery
  | ListSecurityPoliciesQuery
  | GetComplianceMappingQuery
  | ListDomainFindingsQuery;
