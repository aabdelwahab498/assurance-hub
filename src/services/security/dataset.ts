/**
 * Deterministic Security Operations reference dataset.
 *
 * Pure data generation — no business logic. Every record satisfies a contract
 * declared in `./types`, so replacing this module with API responses is a
 * drop-in change for the service adapters in `./index.ts`.
 */
import type { RiskLevel, Severity } from "@/shared/enums";
import type {
  CloudResourceFinding,
  ComplianceControl,
  ComplianceFramework,
  ConfigurationCheck,
  ContainerFinding,
  DependencyPackage,
  Evidence,
  RemediationTask,
  ScanLogLine,
  ScanProfile,
  SecretFinding,
  SecurityAsset,
  SecurityCheck,
  SecurityDomain,
  SecurityException,
  SecurityPolicy,
  SecurityReportDefinition,
  SecurityScan,
  SeverityRule,
  SurfaceEntry,
  Vulnerability,
} from "./types";

/* --------------------------------------------------------------- helpers */

const NOW = Date.UTC(2026, 6, 30, 12, 0, 0);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry(20260730);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hourOffset = 0) =>
  new Date(NOW - daysAgo * 86400000 - hourOffset * 3600000).toISOString();

const dayLabels = (n: number) =>
  Array.from({ length: n }, (_, i) => new Date(NOW - (n - 1 - i) * 86400000).toISOString().slice(0, 10));

const severities: Severity[] = ["critical", "high", "medium", "low"];
const severityWeights: Record<Severity, number> = { critical: 0.09, high: 0.24, medium: 0.39, low: 0.28, info: 0 };

function weightedSeverity(): Severity {
  const r = rnd();
  let acc = 0;
  for (const s of severities) {
    acc += severityWeights[s];
    if (r <= acc) return s;
  }
  return "low";
}

const riskFor = (s: Severity): RiskLevel =>
  s === "critical" ? "critical" : s === "high" ? "high" : s === "medium" ? "moderate" : "low";

const cvssFor = (s: Severity) =>
  Number(
    (s === "critical" ? 9 + rnd() : s === "high" ? 7 + rnd() * 1.9 : s === "medium" ? 4 + rnd() * 2.9 : 0.5 + rnd() * 3.4).toFixed(
      1,
    ),
  );

const emptyCounts = (): Record<Severity, number> => ({ critical: 0, high: 0, medium: 0, low: 0, info: 0 });

/* ---------------------------------------------------------------- people */

export const securityOwners = [
  "Dana Whitfield",
  "Omar Haddad",
  "Rita Kovac",
  "Ines Duarte",
  "Jae-won Park",
  "Marta Lindqvist",
  "Ibrahim Nasser",
  "Sofia Reyes",
  "Tobias Fenn",
  "Lea Bouchard",
];

const teams = ["Platform Security", "AppSec", "Cloud Ops", "Payments", "Identity", "Data Engineering"];

export const securityProjects = [
  { id: "prj-atlas-api", name: "Atlas Payments API" },
  { id: "prj-nimbus-console", name: "Nimbus Console" },
  { id: "prj-vault-idp", name: "Vault Identity Provider" },
  { id: "prj-orion-mobile", name: "Orion Mobile" },
  { id: "prj-helios-data", name: "Helios Data Platform" },
  { id: "prj-sentinel-edge", name: "Sentinel Edge Gateway" },
];

const environments = ["production", "staging", "qa", "development"] as const;

/* ---------------------------------------------------------------- assets */

const assetSeeds: { name: string; type: SecurityAsset["type"]; identifier: string; tech: string[] }[] = [
  { name: "atlas-payments-api", type: "api", identifier: "https://api.atlas.northwind.io", tech: ["ASP.NET Core 9", "PostgreSQL", "Redis"] },
  { name: "atlas-ledger-worker", type: "server", identifier: "10.44.2.18", tech: ["ASP.NET Core 9", "RabbitMQ"] },
  { name: "nimbus-console-web", type: "application", identifier: "https://console.northwind.io", tech: ["React 19", "Vite", "Nginx"] },
  { name: "console.northwind.io", type: "domain", identifier: "console.northwind.io", tech: ["Cloudflare", "TLS 1.3"] },
  { name: "auth.northwind.io", type: "subdomain", identifier: "auth.northwind.io", tech: ["OpenID Connect", "Kestrel"] },
  { name: "vault-idp", type: "application", identifier: "https://auth.northwind.io", tech: ["ASP.NET Core", "OpenIddict"] },
  { name: "orion-mobile-android", type: "mobile-app", identifier: "io.northwind.orion", tech: ["Kotlin", "OkHttp"] },
  { name: "orion-mobile-ios", type: "mobile-app", identifier: "io.northwind.orion.ios", tech: ["Swift", "Alamofire"] },
  { name: "helios-spark-cluster", type: "cloud-resource", identifier: "arn:aws:emr:eu-west-1:cluster/helios", tech: ["Spark", "S3", "IAM"] },
  { name: "helios-datalake-bucket", type: "cloud-resource", identifier: "s3://northwind-helios-datalake", tech: ["S3", "KMS"] },
  { name: "sentinel-edge-gateway", type: "server", identifier: "edge-gw-01.northwind.io", tech: ["Envoy", "Go"] },
  { name: "northwind/atlas-payments-api", type: "repository", identifier: "github.com/northwind/atlas-payments-api", tech: ["C#", "SQL"] },
  { name: "northwind/nimbus-console", type: "repository", identifier: "github.com/northwind/nimbus-console", tech: ["TypeScript"] },
  { name: "atlas-api:2026.7.3", type: "container", identifier: "registry.northwind.io/atlas-api:2026.7.3", tech: ["Alpine 3.20", ".NET 9"] },
  { name: "nimbus-web:2026.7.1", type: "container", identifier: "registry.northwind.io/nimbus-web:2026.7.1", tech: ["Nginx", "Node 22"] },
  { name: "payments-db-primary", type: "cloud-resource", identifier: "azure:sql/payments-primary", tech: ["Azure SQL", "TDE"] },
  { name: "cdn.northwind.io", type: "subdomain", identifier: "cdn.northwind.io", tech: ["Cloudfront"] },
  { name: "status.northwind.io", type: "subdomain", identifier: "status.northwind.io", tech: ["Static", "S3"] },
  { name: "partner-api-gateway", type: "api", identifier: "https://partner.northwind.io/v2", tech: ["Azure APIM"] },
  { name: "northwind-corp-vpn", type: "server", identifier: "vpn.northwind.io", tech: ["WireGuard"] },
];

export const assets: SecurityAsset[] = assetSeeds.map((seed, i) => {
  const project = securityProjects[i % securityProjects.length];
  const findings = emptyCounts();
  severities.forEach((s) => {
    findings[s] = int(0, s === "critical" ? 3 : s === "high" ? 7 : 14);
  });
  const riskScore = findings.critical * 25 + findings.high * 12 + findings.medium * 4 + findings.low;
  return {
    id: `ast-${i + 1}`,
    name: seed.name,
    type: seed.type,
    identifier: seed.identifier,
    projectId: project.id,
    projectName: project.name,
    environment: environments[i % environments.length],
    owner: securityOwners[i % securityOwners.length],
    team: teams[i % teams.length],
    exposure: seed.type === "domain" || seed.type === "subdomain" || seed.type === "api" ? "public" : i % 4 === 0 ? "internal" : "private",
    riskLevel: riskScore > 70 ? "critical" : riskScore > 45 ? "high" : riskScore > 20 ? "moderate" : "low",
    riskScore: Math.min(100, riskScore),
    findings,
    technologies: seed.tech,
    tags: [seed.type, project.name.split(" ")[0].toLowerCase()],
    status: i % 9 === 0 ? "unscanned" : i % 5 === 0 ? "monitored" : "active",
    lastScannedAt: i % 9 === 0 ? undefined : iso(int(0, 12), int(0, 20)),
    createdAt: iso(int(200, 700)),
    updatedAt: iso(int(0, 10)),
  };
});

/* -------------------------------------------------------- attack surface */

const surfaceSeeds: { kind: SurfaceEntry["kind"]; value: string; detail: string }[] = [
  { kind: "domain", value: "northwind.io", detail: "Apex domain, registrar lock enabled" },
  { kind: "subdomain", value: "console.northwind.io", detail: "Primary customer console" },
  { kind: "subdomain", value: "auth.northwind.io", detail: "OIDC authorization server" },
  { kind: "subdomain", value: "api.atlas.northwind.io", detail: "Payments API edge" },
  { kind: "subdomain", value: "legacy.northwind.io", detail: "Deprecated portal, still resolving" },
  { kind: "subdomain", value: "staging.northwind.io", detail: "Pre-production, basic auth missing" },
  { kind: "subdomain", value: "cdn.northwind.io", detail: "Static asset distribution" },
  { kind: "port", value: "443/tcp", detail: "TLS 1.3, HTTP/2 enabled" },
  { kind: "port", value: "80/tcp", detail: "Redirects to 443 (301)" },
  { kind: "port", value: "22/tcp", detail: "SSH exposed on edge gateway" },
  { kind: "port", value: "5432/tcp", detail: "PostgreSQL reachable from VPC peering" },
  { kind: "port", value: "6379/tcp", detail: "Redis without TLS on internal subnet" },
  { kind: "service", value: "Envoy 1.31", detail: "Edge proxy on sentinel-edge-gateway" },
  { kind: "service", value: "Kestrel", detail: "ASP.NET Core host, server header exposed" },
  { kind: "service", value: "Nginx 1.27", detail: "Static hosting for console" },
  { kind: "certificate", value: "*.northwind.io", detail: "Let's Encrypt R11, RSA-2048" },
  { kind: "certificate", value: "partner.northwind.io", detail: "DigiCert EV, expires soon" },
  { kind: "dns", value: "TXT _dmarc", detail: "p=none — no enforcement" },
  { kind: "dns", value: "CNAME shop.northwind.io", detail: "Points to unclaimed SaaS host" },
  { kind: "technology", value: "React 19", detail: "Detected on console.northwind.io" },
  { kind: "technology", value: "jQuery 1.12.4", detail: "Legacy portal, known XSS vectors" },
  { kind: "technology", value: "Cloudflare WAF", detail: "Managed ruleset 2026.06" },
];

export const surfaceEntries: SurfaceEntry[] = surfaceSeeds.map((seed, i) => {
  const asset = assets[i % assets.length];
  const sev = weightedSeverity();
  return {
    id: `srf-${i + 1}`,
    kind: seed.kind,
    value: seed.value,
    assetId: asset.id,
    assetName: asset.name,
    detail: seed.detail,
    exposure: i % 3 === 0 ? "public" : i % 3 === 1 ? "internal" : "private",
    riskLevel: riskFor(sev),
    discoveredAt: iso(int(1, 90)),
    verifiedAt: iso(int(0, 5)),
    expiresAt: seed.kind === "certificate" ? iso(-int(5, 120)) : undefined,
    status: i % 11 === 0 ? "retired" : i % 7 === 0 ? "changed" : "active",
    source: pick(["passive-dns", "port-scan", "crawler", "cloud-inventory", "manual"] as const),
    createdAt: iso(int(30, 300)),
    updatedAt: iso(int(0, 6)),
  };
});

export const discoveryTimeline = dayLabels(30).map((date, i) => ({
  date,
  discovered: 2 + ((i * 5) % 7),
  retired: (i * 3) % 4,
}));

/* -------------------------------------------------- vulnerability catalog */

interface VulnSeed {
  domain: SecurityDomain;
  category: string;
  title: string;
  cwe: string;
  cweTitle: string;
  owasp: string;
  mitre: string;
  severity: Severity;
  location: string;
  description: string;
  rootCause: string;
  fix: string;
}

const vulnSeeds: VulnSeed[] = [
  { domain: "web", category: "SQL Injection", title: "Blind SQL injection in settlement search filter", cwe: "CWE-89", cweTitle: "Improper Neutralization of Special Elements used in an SQL Command", owasp: "A03:2021", mitre: "T1190", severity: "critical", location: "POST /v2/settlements/search", description: "The `merchantRef` parameter is concatenated into a dynamic SQL predicate. Time-based payloads produce measurable response delays, confirming injectable context.", rootCause: "Raw string interpolation in the settlement repository instead of parameterised commands.", fix: "Replace string concatenation with parameterised Dapper/EF Core queries and add an allow-list validator for sort columns." },
  { domain: "web", category: "Cross-Site Scripting", title: "Stored XSS in merchant display name", cwe: "CWE-79", cweTitle: "Improper Neutralization of Input During Web Page Generation", owasp: "A03:2021", mitre: "T1059.007", severity: "high", location: "GET /merchants/{id}/profile", description: "Merchant display names are rendered with `dangerouslySetInnerHTML` in the admin console, allowing persisted script execution for any operator viewing the profile.", rootCause: "HTML sink used for untrusted operator-supplied content.", fix: "Render as text, sanitise on write with a strict allow-list, and enable a nonce-based CSP." },
  { domain: "web", category: "CSRF", title: "Missing anti-forgery token on payout approval", cwe: "CWE-352", cweTitle: "Cross-Site Request Forgery", owasp: "A01:2021", mitre: "T1204", severity: "high", location: "POST /payouts/{id}/approve", description: "State-changing approval endpoint accepts cookie-authenticated cross-origin form posts without an anti-forgery token or SameSite protection.", rootCause: "Endpoint excluded from the global anti-forgery filter during a hotfix.", fix: "Re-enable the anti-forgery filter, set SameSite=Strict on the session cookie, and require re-authentication for payouts." },
  { domain: "web", category: "SSRF", title: "Server-side request forgery via webhook validation", cwe: "CWE-918", cweTitle: "Server-Side Request Forgery", owasp: "A10:2021", mitre: "T1090", severity: "critical", location: "POST /integrations/webhooks/validate", description: "The webhook validation probe follows arbitrary user-supplied URLs, including link-local metadata endpoints.", rootCause: "No egress allow-list or IP range denial on the outbound HTTP client.", fix: "Resolve and pin the destination IP, deny RFC1918 and 169.254.0.0/16, and route probes through an egress proxy." },
  { domain: "web", category: "Open Redirect", title: "Unvalidated redirect in post-login return URL", cwe: "CWE-601", cweTitle: "URL Redirection to Untrusted Site", owasp: "A01:2021", mitre: "T1566", severity: "medium", location: "GET /signin?returnUrl=", description: "`returnUrl` accepts absolute external URLs, enabling credential-phishing chains that appear to originate from the trusted domain.", rootCause: "Only a `startsWith('/')` check is applied, which protocol-relative URLs bypass.", fix: "Validate against a registered relative-path allow-list and reject protocol-relative values." },
  { domain: "web", category: "File Upload", title: "Unrestricted file type on dispute evidence upload", cwe: "CWE-434", cweTitle: "Unrestricted Upload of File with Dangerous Type", owasp: "A04:2021", mitre: "T1105", severity: "high", location: "POST /disputes/{id}/evidence", description: "Content type is trusted from the client; SVG and HTML uploads are stored and served from the primary origin.", rootCause: "MIME validated from request header rather than file signature.", fix: "Validate magic bytes, re-encode images, and serve user content from an isolated sandbox domain." },
  { domain: "api", category: "BOLA", title: "Broken object level authorization on invoice retrieval", cwe: "CWE-639", cweTitle: "Authorization Bypass Through User-Controlled Key", owasp: "API1:2023", mitre: "T1078", severity: "critical", location: "GET /v2/invoices/{invoiceId}", description: "Invoice identifiers are sequential and the handler omits a tenant ownership check, exposing cross-tenant financial records.", rootCause: "Tenant scoping applied at list level only, not on direct fetch.", fix: "Enforce tenant predicate in the data layer and switch to opaque identifiers." },
  { domain: "api", category: "Rate Limiting", title: "No rate limiting on token introspection endpoint", cwe: "CWE-770", cweTitle: "Allocation of Resources Without Limits or Throttling", owasp: "API4:2023", mitre: "T1499", severity: "medium", location: "POST /connect/introspect", description: "Endpoint permits unbounded request volume from a single client credential, enabling enumeration and resource exhaustion.", rootCause: "Rate-limit policy not attached to the OIDC endpoint group.", fix: "Attach a sliding-window limiter per client and per IP with 429 responses and Retry-After." },
  { domain: "api", category: "Mass Assignment", title: "Mass assignment allows privilege field injection", cwe: "CWE-915", cweTitle: "Improperly Controlled Modification of Dynamically-Determined Object Attributes", owasp: "API3:2023", mitre: "T1548", severity: "high", location: "PATCH /v2/users/{id}", description: "The user update handler binds the full entity, allowing `role` and `isServiceAccount` to be set by any authenticated caller.", rootCause: "Entity bound directly instead of a restricted DTO.", fix: "Bind an explicit update DTO and ignore unknown properties." },
  { domain: "api", category: "GraphQL", title: "GraphQL introspection and unbounded query depth in production", cwe: "CWE-200", cweTitle: "Exposure of Sensitive Information to an Unauthorized Actor", owasp: "API8:2023", mitre: "T1213", severity: "medium", location: "POST /graphql", description: "Schema introspection is enabled and no depth or complexity limit is enforced, allowing schema discovery and expensive nested queries.", rootCause: "Development GraphQL options shipped to production configuration.", fix: "Disable introspection outside development and enforce depth, complexity, and cost limits." },
  { domain: "api", category: "Excessive Data Exposure", title: "Customer endpoint returns full PAN metadata", cwe: "CWE-213", cweTitle: "Exposure of Sensitive Information Due to Incompatible Policies", owasp: "API3:2023", mitre: "T1005", severity: "high", location: "GET /v2/customers/{id}", description: "The customer projection includes card BIN, expiry, and internal risk scoring not required by any client.", rootCause: "Domain entity serialised directly to the API response.", fix: "Introduce a response DTO with explicit field selection and PCI-scoped redaction." },
  { domain: "authentication", category: "Session Management", title: "Session identifier not rotated after privilege elevation", cwe: "CWE-384", cweTitle: "Session Fixation", owasp: "A07:2021", mitre: "T1563", severity: "high", location: "POST /connect/token", description: "Step-up authentication reuses the pre-elevation session identifier, permitting fixation against elevated sessions.", rootCause: "Session regeneration omitted on the MFA completion path.", fix: "Regenerate the session identifier and invalidate the prior token on every privilege change." },
  { domain: "authentication", category: "Password Policy", title: "Password policy permits known-breached credentials", cwe: "CWE-521", cweTitle: "Weak Password Requirements", owasp: "A07:2021", mitre: "T1110", severity: "medium", location: "POST /account/password", description: "Only an eight-character minimum is enforced; breached-password screening is disabled.", rootCause: "Identity options configured without a compromised-credential check.", fix: "Raise minimum length, add a breached-password screen, and support passphrases up to 128 characters." },
  { domain: "authentication", category: "MFA", title: "MFA can be skipped through legacy device-trust cookie", cwe: "CWE-287", cweTitle: "Improper Authentication", owasp: "A07:2021", mitre: "T1556", severity: "critical", location: "GET /account/mfa/challenge", description: "A long-lived device-trust cookie signed with a legacy key bypasses the MFA challenge without expiry validation.", rootCause: "Legacy signing key never retired and no absolute lifetime on the trust cookie.", fix: "Retire the legacy key, bind trust cookies to device fingerprint, and cap lifetime to 14 days." },
  { domain: "authentication", category: "JWT", title: "JWT accepted without audience validation", cwe: "CWE-347", cweTitle: "Improper Verification of Cryptographic Signature", owasp: "A02:2021", mitre: "T1550", severity: "high", location: "Bearer token middleware", description: "Token validation parameters set `ValidateAudience = false`, so tokens minted for other relying parties are accepted.", rootCause: "Validation relaxed during a multi-tenant migration and never restored.", fix: "Enable audience validation with an explicit valid-audience list per API." },
  { domain: "authentication", category: "Brute Force", title: "No lockout on credential verification endpoint", cwe: "CWE-307", cweTitle: "Improper Restriction of Excessive Authentication Attempts", owasp: "A07:2021", mitre: "T1110.001", severity: "high", location: "POST /account/verify", description: "Unlimited verification attempts are permitted per account with no lockout, backoff, or alerting.", rootCause: "Lockout applied to sign-in only, not to the verification endpoint.", fix: "Apply progressive backoff and account lockout consistently across all credential endpoints." },
  { domain: "authorization", category: "RBAC", title: "Role check missing on merchant settings mutation", cwe: "CWE-862", cweTitle: "Missing Authorization", owasp: "A01:2021", mitre: "T1078.004", severity: "critical", location: "PUT /merchants/{id}/settings", description: "The endpoint authenticates the caller but never validates the operator role, so read-only analysts can change payout accounts.", rootCause: "Authorization policy attribute removed during controller refactor.", fix: "Reapply the `MerchantAdmin` policy and add contract tests for every mutating route." },
  { domain: "authorization", category: "Privilege Escalation", title: "Support impersonation grants permanent elevated scope", cwe: "CWE-269", cweTitle: "Improper Privilege Management", owasp: "A01:2021", mitre: "T1078", severity: "high", location: "POST /admin/impersonate", description: "Impersonation issues a token with administrative scopes that outlives the support session.", rootCause: "Impersonation token issued from the standard token pipeline without scope narrowing.", fix: "Issue short-lived, scope-narrowed impersonation tokens with mandatory audit reason." },
  { domain: "authorization", category: "IDOR", title: "Insecure direct object reference on export download", cwe: "CWE-639", cweTitle: "Authorization Bypass Through User-Controlled Key", owasp: "A01:2021", mitre: "T1530", severity: "high", location: "GET /exports/{exportId}/download", description: "Export identifiers are guessable GUID-v1 values and ownership is not verified before streaming the file.", rootCause: "Ownership check performed in the UI layer only.", fix: "Verify ownership server side and issue signed, expiring download URLs." },
  { domain: "authorization", category: "Multi-Tenancy", title: "Tenant boundary not enforced on reporting warehouse queries", cwe: "CWE-1220", cweTitle: "Insufficient Granularity of Access Control", owasp: "A01:2021", mitre: "T1213", severity: "critical", location: "POST /reports/query", description: "Analytical queries execute against a shared warehouse view without a tenant predicate injected server side.", rootCause: "Tenant filter supplied by the client payload rather than derived from the token.", fix: "Derive tenant identity from claims and enforce row-level security in the warehouse." },
  { domain: "dependency", category: "Known CVE", title: "Transitive dependency with remote code execution (CVE-2026-3184)", cwe: "CWE-502", cweTitle: "Deserialization of Untrusted Data", owasp: "A06:2021", mitre: "T1195.002", severity: "critical", location: "packages/atlas-api/Atlas.Api.csproj", description: "A transitive serialization package resolves to a version affected by an unauthenticated deserialization RCE.", rootCause: "No lockfile pinning or automated dependency update policy.", fix: "Pin the fixed version, add a central package management override, and enable automated dependency PRs." },
  { domain: "dependency", category: "Outdated Package", title: "jQuery 1.12.4 bundled on legacy portal", cwe: "CWE-1104", cweTitle: "Use of Unmaintained Third Party Components", owasp: "A06:2021", mitre: "T1190", severity: "medium", location: "legacy-portal/vendor/jquery.min.js", description: "An end-of-life jQuery build with published prototype pollution and XSS issues is served on a public host.", rootCause: "Legacy bundle never migrated during the console rewrite.", fix: "Remove the legacy portal or upgrade to a supported release and re-test." },
  { domain: "dependency", category: "License Risk", title: "Copyleft licensed component in distributed binary", cwe: "CWE-1357", cweTitle: "Reliance on Insufficiently Trustworthy Component", owasp: "A06:2021", mitre: "T1195", severity: "low", location: "orion-mobile/build.gradle.kts", description: "A GPL-3.0 licensed component is linked into a distributed mobile artifact, creating a distribution obligation.", rootCause: "No license policy gate in the mobile build pipeline.", fix: "Replace with a permissively licensed equivalent or obtain a commercial exception." },
  { domain: "secrets", category: "Hardcoded Credential", title: "Hardcoded service account key committed to repository", cwe: "CWE-798", cweTitle: "Use of Hard-coded Credentials", owasp: "A07:2021", mitre: "T1552.001", severity: "critical", location: "src/Atlas.Api/appsettings.Staging.json", description: "A staging service-account key was committed and remains valid; the credential also grants read access to production storage.", rootCause: "Secrets committed instead of sourced from the secret store.", fix: "Revoke and rotate the key, purge from history, and enforce pre-commit secret scanning." },
  { domain: "secrets", category: "Exposed Token", title: "Personal access token present in CI log output", cwe: "CWE-532", cweTitle: "Insertion of Sensitive Information into Log File", owasp: "A09:2021", mitre: "T1552.004", severity: "high", location: "pipelines/release.yml", description: "A token is echoed by a debug step and retained in build logs accessible to all engineers.", rootCause: "Debug echo left enabled and no log masking configured.", fix: "Remove the debug step, register the value as a masked secret, and purge retained logs." },
  { domain: "configuration", category: "Security Headers", title: "Content-Security-Policy header missing on console", cwe: "CWE-693", cweTitle: "Protection Mechanism Failure", owasp: "A05:2021", mitre: "T1059.007", severity: "medium", location: "console.northwind.io", description: "No CSP is emitted, removing a key mitigation against injected script execution.", rootCause: "Header middleware not applied to the static hosting path.", fix: "Emit a nonce-based CSP with `default-src 'self'` and report-only rollout." },
  { domain: "configuration", category: "TLS", title: "TLS 1.0/1.1 still negotiated on partner gateway", cwe: "CWE-327", cweTitle: "Use of a Broken or Risky Cryptographic Algorithm", owasp: "A02:2021", mitre: "T1040", severity: "high", location: "partner.northwind.io:443", description: "Legacy TLS versions and CBC cipher suites remain enabled for backwards compatibility with two partners.", rootCause: "Deprecated protocol allowance never revisited after partner migration.", fix: "Disable TLS below 1.2, remove CBC suites, and notify remaining partners." },
  { domain: "configuration", category: "Cookies", title: "Session cookie missing Secure and SameSite attributes", cwe: "CWE-614", cweTitle: "Sensitive Cookie Without 'Secure' Attribute", owasp: "A05:2021", mitre: "T1539", severity: "medium", location: "Set-Cookie: nw.session", description: "The session cookie omits `Secure` and `SameSite`, permitting transmission over plaintext and cross-site submission.", rootCause: "Cookie policy defaults not overridden for the console host.", fix: "Set Secure, HttpOnly, and SameSite=Strict for all session cookies." },
  { domain: "configuration", category: "CORS", title: "Wildcard CORS origin with credentials enabled", cwe: "CWE-942", cweTitle: "Permissive Cross-domain Policy with Untrusted Domains", owasp: "A05:2021", mitre: "T1190", severity: "high", location: "Access-Control-Allow-Origin: *", description: "The API reflects arbitrary origins while allowing credentials, defeating same-origin protections.", rootCause: "Permissive development CORS policy promoted to production.", fix: "Replace with an explicit origin allow-list and disable credential reflection." },
  { domain: "cloud", category: "IAM", title: "IAM role grants wildcard action on production account", cwe: "CWE-732", cweTitle: "Incorrect Permission Assignment for Critical Resource", owasp: "A01:2021", mitre: "T1098", severity: "critical", location: "arn:aws:iam::prod:role/helios-etl", description: "The ETL execution role is attached to a policy allowing `*:*`, far exceeding required data-lake access.", rootCause: "Temporary broad policy attached during migration and never scoped down.", fix: "Replace with least-privilege policy generated from access analyzer findings." },
  { domain: "cloud", category: "Storage", title: "Data lake bucket allows public list access", cwe: "CWE-1188", cweTitle: "Insecure Default Initialization of Resource", owasp: "A05:2021", mitre: "T1530", severity: "critical", location: "s3://northwind-helios-datalake", description: "Bucket ACL permits anonymous listing of object keys, revealing customer identifiers in filenames.", rootCause: "Public access block disabled to support a legacy export job.", fix: "Enable account-level public access block and move exports to presigned URLs." },
  { domain: "cloud", category: "Secrets Manager", title: "Key vault secret without rotation policy", cwe: "CWE-320", cweTitle: "Key Management Errors", owasp: "A02:2021", mitre: "T1552.005", severity: "medium", location: "azure:keyvault/nw-prod/payments-signing", description: "The payment signing secret has no rotation policy and is 512 days old.", rootCause: "Rotation not configured at vault provisioning time.", fix: "Enable automatic rotation at 90 days and alert on expiry." },
  { domain: "cloud", category: "Networking", title: "Security group exposes database port to the internet", cwe: "CWE-668", cweTitle: "Exposure of Resource to Wrong Sphere", owasp: "A05:2021", mitre: "T1046", severity: "critical", location: "sg-0f2a44 (0.0.0.0/0:5432)", description: "An inbound rule permits PostgreSQL access from any source address.", rootCause: "Debug rule added during an incident and left in place.", fix: "Restrict to the application subnet CIDR and require bastion access." },
  { domain: "container", category: "Image Vulnerability", title: "Base image ships with vulnerable OpenSSL build", cwe: "CWE-1104", cweTitle: "Use of Unmaintained Third Party Components", owasp: "A06:2021", mitre: "T1195.002", severity: "high", location: "registry.northwind.io/atlas-api:2026.7.3", description: "The Alpine base layer carries an OpenSSL version affected by a high-severity parsing flaw.", rootCause: "Base image tag pinned to a stale digest.", fix: "Rebuild against the patched base digest and enable weekly base refresh." },
  { domain: "container", category: "Dockerfile", title: "Container runs as root with writable filesystem", cwe: "CWE-250", cweTitle: "Execution with Unnecessary Privileges", owasp: "A05:2021", mitre: "T1611", severity: "high", location: "atlas-api/Dockerfile", description: "No `USER` directive is present and the root filesystem is writable at runtime.", rootCause: "Hardening directives missing from the service Dockerfile template.", fix: "Add a non-root user, set readOnlyRootFilesystem, and drop all Linux capabilities." },
  { domain: "container", category: "Kubernetes", title: "Pod security context allows privilege escalation", cwe: "CWE-269", cweTitle: "Improper Privilege Management", owasp: "A05:2021", mitre: "T1611", severity: "critical", location: "k8s/atlas-api/deployment.yaml", description: "`allowPrivilegeEscalation` is unset and the pod mounts the default service account token.", rootCause: "Deployment manifest predates the pod security baseline.", fix: "Apply the restricted pod security standard and disable service account token automount." },
  { domain: "container", category: "Registry", title: "Registry permits unsigned image pulls", cwe: "CWE-347", cweTitle: "Improper Verification of Cryptographic Signature", owasp: "A08:2021", mitre: "T1525", severity: "medium", location: "registry.northwind.io", description: "Image signature verification is advisory; unsigned images deploy successfully to staging.", rootCause: "Admission policy configured in warn mode only.", fix: "Enforce cosign verification in admission control for all clusters." },
  { domain: "network", category: "Port Exposure", title: "SSH exposed to the public internet on edge gateway", cwe: "CWE-284", cweTitle: "Improper Access Control", owasp: "A01:2021", mitre: "T1021.004", severity: "high", location: "edge-gw-01.northwind.io:22", description: "Port 22 accepts connections from any source with password authentication enabled as a fallback.", rootCause: "Firewall exception added for vendor maintenance.", fix: "Restrict to bastion CIDR, disable password authentication, and require certificate-based access." },
  { domain: "network", category: "Protocol Security", title: "Internal Redis reachable without TLS or auth", cwe: "CWE-306", cweTitle: "Missing Authentication for Critical Function", owasp: "A07:2021", mitre: "T1210", severity: "high", location: "10.44.2.31:6379", description: "The cache accepts unauthenticated plaintext connections from any peered VPC.", rootCause: "Cache provisioned from a template without auth or in-transit encryption.", fix: "Enable requirepass with a vault-sourced secret and enforce TLS." },
  { domain: "network", category: "DNS", title: "Dangling CNAME enables subdomain takeover", cwe: "CWE-350", cweTitle: "Reliance on Reverse DNS Resolution", owasp: "A05:2021", mitre: "T1584.001", severity: "critical", location: "shop.northwind.io", description: "The record points to an unclaimed SaaS host, allowing an attacker to serve content on a trusted subdomain.", rootCause: "SaaS trial decommissioned without removing the DNS record.", fix: "Remove the record and add DNS hygiene checks to the offboarding runbook." },
];

const exploitMaturities: Vulnerability["exploitMaturity"][] = ["unproven", "proof-of-concept", "functional", "weaponized"];
const statuses: Vulnerability["status"][] = ["open", "triaged", "in-progress", "resolved", "ignored"];

function buildVulnerability(seed: VulnSeed, i: number): Vulnerability {
  const project = securityProjects[i % securityProjects.length];
  const asset = assets[(i * 3) % assets.length];
  const severity = seed.severity;
  const cvss = cvssFor(severity);
  const status = i % 7 === 0 ? "resolved" : i % 11 === 0 ? "ignored" : statuses[i % 3];
  const firstSeen = iso(int(10, 180));
  const key = `SEC-${1000 + i}`;
  return {
    id: `vul-${i + 1}`,
    key,
    title: seed.title,
    description: seed.description,
    domain: seed.domain,
    category: seed.category,
    severity,
    riskLevel: riskFor(severity),
    status,
    cvssScore: cvss,
    cvssVector: `CVSS:3.1/AV:N/AC:${severity === "critical" ? "L" : "H"}/PR:${severity === "low" ? "H" : "N"}/UI:N/S:U/C:H/I:${severity === "low" ? "L" : "H"}/A:L`,
    epss: Number((rnd() * (severity === "critical" ? 0.9 : 0.4)).toFixed(3)),
    cwe: seed.cwe,
    cweTitle: seed.cweTitle,
    owasp: seed.owasp,
    mitre: seed.mitre,
    projectId: project.id,
    projectName: project.name,
    assetId: asset.id,
    assetName: asset.name,
    environment: environments[i % environments.length],
    location: seed.location,
    assignee: i % 4 === 0 ? undefined : securityOwners[i % securityOwners.length],
    reporter: i % 3 === 0 ? "Automated Scanner" : securityOwners[(i + 3) % securityOwners.length],
    firstSeenAt: firstSeen,
    lastSeenAt: iso(int(0, 6)),
    resolvedAt: status === "resolved" ? iso(int(1, 8)) : undefined,
    falsePositive: i % 17 === 0,
    exploitMaturity: exploitMaturities[i % exploitMaturities.length],
    evidenceIds: [`evd-${i * 3 + 1}`, `evd-${i * 3 + 2}`, `evd-${i * 3 + 3}`],
    relatedIds: [`vul-${((i + 5) % vulnSeeds.length) + 1}`, `vul-${((i + 11) % vulnSeeds.length) + 1}`],
    tags: [seed.domain, seed.category.toLowerCase().replace(/\s+/g, "-"), project.name.split(" ")[0].toLowerCase()],
    attackPath: [
      { id: `${key}-p1`, order: 1, label: "Initial access", detail: `Attacker reaches ${seed.location} from the public internet.`, technique: seed.mitre },
      { id: `${key}-p2`, order: 2, label: "Exploitation", detail: `${seed.category} weakness is triggered with a crafted request.`, technique: "T1190" },
      { id: `${key}-p3`, order: 3, label: "Impact", detail: `Unauthorised access to ${asset.name} data or control plane.`, technique: "T1005" },
    ],
    references: [
      { label: `${seed.cwe} — ${seed.cweTitle}`, url: `https://cwe.mitre.org/data/definitions/${seed.cwe.split("-")[1]}.html` },
      { label: `OWASP ${seed.owasp}`, url: "https://owasp.org/Top10/" },
      { label: `MITRE ATT&CK ${seed.mitre}`, url: `https://attack.mitre.org/techniques/${seed.mitre.replace(".", "/")}/` },
    ],
    history: [
      { id: `${key}-h1`, at: firstSeen, actor: "Automated Scanner", action: "Detected", detail: `Reported by the ${seed.domain} engine.` },
      { id: `${key}-h2`, at: iso(int(4, 30)), actor: securityOwners[i % securityOwners.length], action: "Triaged", detail: `Severity confirmed as ${severity}.` },
      { id: `${key}-h3`, at: iso(int(0, 3)), actor: securityOwners[(i + 2) % securityOwners.length], action: "Commented", detail: "Remediation plan attached to the sprint backlog." },
    ],
    remediation: {
      rootCause: seed.rootCause,
      recommendedFix: seed.fix,
      manualSteps: [
        `Reproduce against ${asset.name} in a non-production environment.`,
        seed.fix,
        "Add a regression test covering the exploited path.",
        "Re-run the targeted security scan and confirm zero findings.",
      ],
      developerNotes: `Owning team: ${teams[i % teams.length]}. Coordinate the change with the ${project.name} release train and note the ${seed.cwe} mapping in the pull request.`,
      verification: [
        { id: `${key}-v1`, label: "Fix merged to default branch", done: status === "resolved" },
        { id: `${key}-v2`, label: "Regression test added", done: status === "resolved" || i % 3 === 0 },
        { id: `${key}-v3`, label: "Re-scan clean", done: status === "resolved" },
        { id: `${key}-v4`, label: "Security sign-off recorded", done: status === "resolved" && i % 2 === 0 },
      ],
      effort: severity === "critical" ? "high" : severity === "high" ? "medium" : "low",
      patchDiff: `--- a/${seed.location.split(" ").pop()}\n+++ b/${seed.location.split(" ").pop()}\n@@\n-  // vulnerable: ${seed.rootCause}\n+  // hardened: ${seed.fix}\n`,
    },
    impact: {
      business: `A successful exploit against ${project.name} could interrupt customer operations and trigger regulatory reporting obligations.`,
      technical: `${seed.category} on ${seed.location} allows an attacker to influence ${asset.name} behaviour beyond its intended trust boundary.`,
      affectedUsers: int(120, 48000),
      dataAtRisk: pick(["Payment records", "Customer PII", "Authentication material", "Internal telemetry", "Merchant settlement data"]),
      likelihood: severity === "critical" ? "likely" : severity === "high" ? "possible" : "unlikely",
    },
    technicalDetails: `Engine: ${seed.domain}-analyzer v4.2\nTarget: ${seed.location}\nAsset: ${asset.name} (${asset.identifier})\nEnvironment: ${environments[i % environments.length]}\nCVSS: ${cvss} (${severity})\nCWE: ${seed.cwe}\nOWASP: ${seed.owasp}\nMITRE: ${seed.mitre}\nConfidence: ${(0.6 + rnd() * 0.39).toFixed(2)}`,
    createdAt: firstSeen,
    updatedAt: iso(int(0, 4)),
  };
}

export const vulnerabilities: Vulnerability[] = vulnSeeds.map(buildVulnerability);

/* -------------------------------------------------------------- evidence */

export const evidence: Evidence[] = vulnerabilities.flatMap((v, i) => {
  const base = i * 3;
  return [
    {
      id: `evd-${base + 1}`,
      findingId: v.id,
      findingKey: v.key,
      kind: "http-request" as const,
      title: "Reproduction request",
      contentType: "text/plain",
      content: `POST ${v.location.replace(/^[A-Z]+\s/, "")} HTTP/2\nHost: api.atlas.northwind.io\nAuthorization: Bearer eyJhbGciOi***REDACTED***\nContent-Type: application/json\nUser-Agent: NorthwindSecurityScanner/4.2\n\n{"merchantRef":"NW-8821' AND SLEEP(5)--","page":1,"pageSize":25}`,
      sizeBytes: 412,
      capturedAt: v.lastSeenAt,
      redacted: true,
      createdAt: v.lastSeenAt,
      updatedAt: v.lastSeenAt,
    },
    {
      id: `evd-${base + 2}`,
      findingId: v.id,
      findingKey: v.key,
      kind: "http-response" as const,
      title: "Observed response",
      contentType: "text/plain",
      content: `HTTP/2 200\nserver: Kestrel\nx-response-time: 5124ms\ncontent-type: application/json\n\n{"items":[],"total":0,"traceId":"00-9f2b17c4d3-01"}`,
      sizeBytes: 268,
      capturedAt: v.lastSeenAt,
      redacted: false,
      createdAt: v.lastSeenAt,
      updatedAt: v.lastSeenAt,
    },
    {
      id: `evd-${base + 3}`,
      findingId: v.id,
      findingKey: v.key,
      kind: (i % 3 === 0 ? "stack-trace" : i % 3 === 1 ? "log" : "headers") as Evidence["kind"],
      title: i % 3 === 0 ? "Server stack trace" : i % 3 === 1 ? "Scanner log excerpt" : "Response headers",
      contentType: "text/plain",
      content:
        i % 3 === 0
          ? `System.Data.SqlClient.SqlException: Timeout expired.\n   at Atlas.Data.SettlementRepository.SearchAsync(SearchQuery query)\n   at Atlas.Api.Controllers.SettlementsController.Search(SearchRequest request)\n   at Microsoft.AspNetCore.Mvc.Infrastructure.ActionMethodExecutor.Execute()`
          : i % 3 === 1
            ? `[12:04:11] INFO  engine=${v.domain} phase=active target=${v.location}\n[12:04:12] WARN  payload=timing baseline=118ms observed=5124ms\n[12:04:12] ERROR finding=${v.key} severity=${v.severity} confidence=0.94`
            : `strict-transport-security: <missing>\ncontent-security-policy: <missing>\nx-frame-options: SAMEORIGIN\nx-content-type-options: nosniff\nreferrer-policy: <missing>`,
      sizeBytes: 512 + i,
      capturedAt: v.lastSeenAt,
      redacted: false,
      createdAt: v.lastSeenAt,
      updatedAt: v.lastSeenAt,
    },
  ];
});

/* ------------------------------------------------------------------ scans */

const scanNames = [
  "Nightly full-surface assessment",
  "Atlas API authenticated deep scan",
  "Console DAST regression",
  "Cloud posture baseline (AWS prod)",
  "Container registry sweep",
  "Dependency and SBOM audit",
  "Secrets history scan",
  "Partner gateway TLS review",
  "Kubernetes admission audit",
  "Pre-release blocking scan",
  "Attack surface discovery",
  "PCI evidence collection run",
];

export const scans: SecurityScan[] = scanNames.map((name, i) => {
  const status = i === 0 ? "running" : i === 1 ? "running" : i === 2 ? "queued" : i % 9 === 4 ? "failed" : "completed";
  const findings = emptyCounts();
  severities.forEach((s) => {
    findings[s] = int(0, s === "critical" ? 4 : s === "high" ? 9 : 18);
  });
  const domains: SecurityDomain[] = [
    ["web", "api", "authentication"],
    ["api", "authorization"],
    ["web", "configuration"],
    ["cloud"],
    ["container"],
    ["dependency"],
    ["secrets"],
    ["configuration", "network"],
    ["container", "configuration"],
    ["web", "api", "dependency", "secrets"],
    ["network"],
    ["cloud", "configuration", "authentication"],
  ][i] as SecurityDomain[];
  return {
    id: `scn-${i + 1}`,
    name,
    profile: (i % 4 === 0 ? "full" : i % 4 === 1 ? "quick" : i % 4 === 2 ? "scheduled" : "custom") as SecurityScan["profile"],
    engines: domains.map((d) => `${d}-analyzer`),
    domains,
    targets: assets.slice(i % 5, (i % 5) + 3).map((a) => ({ assetId: a.id, assetName: a.name, type: a.type })),
    status,
    progress: status === "running" ? int(24, 88) : status === "queued" ? 0 : 100,
    currentPhase:
      status === "running"
        ? pick(["Crawling", "Active probing", "Authentication replay", "Fingerprinting", "Reporting"])
        : status === "queued"
          ? "Waiting for runner"
          : "Complete",
    triggeredBy: i % 3 === 0 ? "Schedule" : securityOwners[i % securityOwners.length],
    startedAt: status === "queued" ? undefined : iso(i, int(0, 10)),
    finishedAt: status === "completed" || status === "failed" ? iso(i, int(0, 4)) : undefined,
    durationMs: status === "queued" ? 0 : int(180, 5400) * 1000,
    requestsSent: status === "queued" ? 0 : int(1200, 96000),
    findings,
    artifacts: [
      { id: `art-${i}-1`, name: "results.sarif", kind: "sarif", sizeBytes: int(40_000, 900_000), url: "#" },
      { id: `art-${i}-2`, name: "traffic.har", kind: "har", sizeBytes: int(200_000, 4_000_000), url: "#" },
      { id: `art-${i}-3`, name: "scan.log", kind: "log", sizeBytes: int(10_000, 300_000), url: "#" },
    ],
    createdAt: iso(i + 1),
    updatedAt: iso(i),
  };
});

export const scanLogs: Record<string, ScanLogLine[]> = Object.fromEntries(
  scans.map((scan) => [
    scan.id,
    Array.from({ length: 42 }, (_, i) => {
      const level: ScanLogLine["level"] = i % 17 === 0 ? "error" : i % 7 === 0 ? "warn" : i % 5 === 0 ? "debug" : "info";
      const target = scan.targets[i % scan.targets.length];
      const engine = scan.engines[i % scan.engines.length];
      return {
        ts: iso(0, 6 - i / 12),
        level,
        source: engine,
        message:
          level === "error"
            ? `probe failed target=${target.assetName} reason=connection reset, retrying (${(i % 3) + 1}/3)`
            : level === "warn"
              ? `finding candidate severity=${weightedSeverity()} target=${target.assetName} confidence=0.${60 + (i % 39)}`
              : level === "debug"
                ? `payload set=${pick(["timing", "boolean", "error-based", "header", "path"])} vectors=${int(12, 400)} target=${target.assetName}`
                : `phase=${pick(["crawl", "fingerprint", "active", "auth-replay", "report"])} target=${target.assetName} requests=${int(20, 900)}`,
      };
    }),
  ]),
);

export const scanProfiles: ScanProfile[] = [
  { id: "sp-quick", name: "Quick scan", description: "Passive checks, headers, TLS and known-CVE matching. Safe for production.", kind: "quick", domains: ["web", "configuration", "dependency"], maxDurationMinutes: 10, concurrency: 8, authenticated: false, enabled: true },
  { id: "sp-full", name: "Full assessment", description: "Complete active assessment across every enabled security domain.", kind: "full", domains: ["web", "api", "authentication", "authorization", "dependency", "secrets", "configuration", "cloud", "container", "network"], maxDurationMinutes: 240, concurrency: 4, authenticated: true, enabled: true },
  { id: "sp-nightly", name: "Nightly regression", description: "Scheduled run against production assets with change-diff reporting.", kind: "scheduled", domains: ["web", "api", "configuration", "dependency"], maxDurationMinutes: 90, concurrency: 6, authenticated: true, enabled: true },
  { id: "sp-release", name: "Release gate", description: "Blocking pre-release scan; fails the pipeline on critical or high findings.", kind: "custom", domains: ["dependency", "secrets", "container", "configuration"], maxDurationMinutes: 30, concurrency: 10, authenticated: false, enabled: true },
  { id: "sp-cloud", name: "Cloud posture", description: "IAM, storage, secrets and network benchmark evaluation across accounts.", kind: "custom", domains: ["cloud"], maxDurationMinutes: 45, concurrency: 3, authenticated: true, enabled: false },
];

/* ------------------------------------------------------------ dependencies */

const packageSeeds: [string, DependencyPackage["ecosystem"], string, string, string][] = [
  ["Newtonsoft.Json", "nuget", "12.0.3", "13.0.3", "MIT"],
  ["System.Text.Encodings.Web", "nuget", "4.7.0", "9.0.1", "MIT"],
  ["Microsoft.Data.SqlClient", "nuget", "5.1.1", "6.0.1", "MIT"],
  ["Serilog", "nuget", "3.1.1", "4.2.0", "Apache-2.0"],
  ["IdentityModel", "nuget", "6.2.0", "7.0.0", "Apache-2.0"],
  ["axios", "npm", "0.27.2", "1.8.4", "MIT"],
  ["lodash", "npm", "4.17.19", "4.17.21", "MIT"],
  ["jquery", "npm", "1.12.4", "3.7.1", "MIT"],
  ["vite", "npm", "7.0.2", "7.1.4", "MIT"],
  ["node-forge", "npm", "0.10.0", "1.3.1", "BSD-3-Clause"],
  ["pyyaml", "pypi", "5.3.1", "6.0.2", "MIT"],
  ["requests", "pypi", "2.25.1", "2.32.3", "Apache-2.0"],
  ["cryptography", "pypi", "3.3.2", "44.0.0", "Apache-2.0"],
  ["log4j-core", "maven", "2.14.1", "2.24.3", "Apache-2.0"],
  ["okhttp", "maven", "4.9.0", "4.12.0", "Apache-2.0"],
  ["ffmpeg-kit", "maven", "4.5.1", "6.0.2", "GPL-3.0"],
  ["golang.org/x/net", "go", "0.17.0", "0.34.0", "BSD-3-Clause"],
  ["openssl-sys", "cargo", "0.9.80", "0.9.104", "MIT"],
];

export const dependencyPackages: DependencyPackage[] = packageSeeds.map(([name, ecosystem, current, latest, license], i) => {
  const cveCount = i % 3 === 0 ? int(1, 3) : i % 4 === 0 ? 1 : 0;
  const licenseRisk: RiskLevel = license.startsWith("GPL") ? "high" : license === "MIT" || license === "Apache-2.0" ? "low" : "moderate";
  return {
    id: `dep-${i + 1}`,
    name,
    ecosystem,
    currentVersion: current,
    latestVersion: latest,
    license,
    licenseRisk,
    direct: i % 3 !== 2,
    outdated: current !== latest,
    projectName: securityProjects[i % securityProjects.length].name,
    cves: Array.from({ length: cveCount }, (_, c) => {
      const sev = weightedSeverity();
      return { id: `CVE-2026-${3000 + i * 7 + c}`, severity: sev, cvss: cvssFor(sev), fixedIn: latest };
    }),
    createdAt: iso(int(60, 400)),
    updatedAt: iso(int(0, 12)),
  };
});

/* ----------------------------------------------------------------- secrets */

const secretSeeds: [SecretFinding["kind"], string, string, number][] = [
  ["api-key", "Generic API key", "src/Atlas.Api/appsettings.Staging.json", 42],
  ["private-key", "RSA private key", "deploy/keys/deploy_rsa", 1],
  ["token", "GitHub personal access token", "pipelines/release.yml", 18],
  ["jwt-secret", "HMAC signing secret", "src/Vault.Idp/appsettings.json", 27],
  ["password", "Database password", "docker-compose.override.yml", 11],
  ["certificate", "PKCS#12 bundle", "infra/certs/partner.pfx", 1],
  ["env-var", "Cloud access key", ".env.production", 6],
  ["api-key", "Payment provider secret", "tests/fixtures/psp.json", 33],
  ["token", "Slack webhook token", "scripts/notify.sh", 9],
  ["password", "SMTP credential", "helm/values.staging.yaml", 51],
];

export const secretFindings: SecretFinding[] = secretSeeds.map(([kind, detector, filePath, line], i) => {
  const sev = i < 4 ? "critical" : i < 7 ? "high" : "medium";
  return {
    id: `sec-${i + 1}`,
    kind,
    detector,
    filePath,
    line,
    maskedValue: `${pick(["sk_live", "ghp", "AKIA", "eyJhb", "xoxb"])}_${"•".repeat(24)}${int(1000, 9999)}`,
    entropy: Number((3.8 + rnd() * 1.6).toFixed(2)),
    severity: sev as Severity,
    status: i % 5 === 0 ? "resolved" : i % 3 === 0 ? "triaged" : "open",
    verified: i % 2 === 0,
    repository: `northwind/${securityProjects[i % securityProjects.length].name.split(" ")[0].toLowerCase()}`,
    commitSha: Array.from({ length: 7 }, () => "0123456789abcdef"[int(0, 15)]).join(""),
    author: securityOwners[i % securityOwners.length],
    createdAt: iso(int(3, 120)),
    updatedAt: iso(int(0, 5)),
  };
});

/* ----------------------------------------------------------- configuration */

const configTargets = ["console.northwind.io", "api.atlas.northwind.io", "auth.northwind.io", "partner.northwind.io"];

const configSeeds: [ConfigurationCheck["group"], string, string, string, ConfigurationCheck["status"], Severity][] = [
  ["headers", "Content-Security-Policy", "nonce-based policy with default-src 'self'", "not set", "fail", "medium"],
  ["headers", "X-Content-Type-Options", "nosniff", "nosniff", "pass", "low"],
  ["headers", "X-Frame-Options", "DENY", "SAMEORIGIN", "warn", "low"],
  ["headers", "Referrer-Policy", "strict-origin-when-cross-origin", "not set", "fail", "low"],
  ["headers", "Permissions-Policy", "camera=(), microphone=()", "not set", "warn", "low"],
  ["https", "HTTP to HTTPS redirect", "301 to https", "301 to https", "pass", "medium"],
  ["hsts", "Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload", "max-age=300", "fail", "high"],
  ["tls", "Minimum TLS version", "TLS 1.2", "TLS 1.0", "fail", "high"],
  ["tls", "Cipher suite strength", "AEAD suites only", "CBC suites enabled", "warn", "medium"],
  ["tls", "Certificate key size", "RSA 2048+ or ECDSA P-256", "RSA 2048", "pass", "low"],
  ["cookies", "Secure attribute", "present on all session cookies", "missing on nw.session", "fail", "medium"],
  ["cookies", "HttpOnly attribute", "present", "present", "pass", "medium"],
  ["cookies", "SameSite attribute", "Strict", "not set", "fail", "medium"],
  ["cors", "Allowed origins", "explicit allow-list", "wildcard with credentials", "fail", "high"],
  ["cors", "Allowed methods", "GET, POST, PATCH", "GET, POST, PATCH, TRACE", "warn", "low"],
  ["csp", "script-src directive", "'self' with nonce", "not set", "fail", "medium"],
  ["csp", "frame-ancestors directive", "'none'", "not set", "fail", "medium"],
  ["referrer", "Cross-origin referrer leakage", "no full URL leakage", "full URL sent", "warn", "low"],
  ["permissions", "Geolocation policy", "disabled", "unrestricted", "warn", "low"],
];

export const configurationChecks: ConfigurationCheck[] = configTargets.flatMap((target, t) =>
  configSeeds.map(([group, name, expected, actual, status, severity], i) => ({
    id: `cfg-${t}-${i}`,
    group,
    name,
    target,
    expected,
    actual: t % 2 === 1 && status === "fail" && i % 3 === 0 ? expected : actual,
    status: t % 2 === 1 && status === "fail" && i % 3 === 0 ? ("pass" as const) : status,
    severity,
    guidance: `Configure ${name} on ${target} to match the platform baseline: ${expected}.`,
  })),
);

/* ----------------------------------------------------------------- cloud */

export const cloudFindings: CloudResourceFinding[] = Array.from({ length: 22 }, (_, i) => {
  const provider = (["aws", "azure", "gcp"] as const)[i % 3];
  const service = (["iam", "storage", "secrets", "networking", "identity", "compute"] as const)[i % 6];
  const sev = weightedSeverity();
  const titles: Record<typeof service, string> = {
    iam: "Overly permissive role policy attached",
    storage: "Bucket lacks default encryption and access logging",
    secrets: "Secret without rotation policy",
    networking: "Ingress rule allows unrestricted source range",
    identity: "Privileged principal without MFA enforcement",
    compute: "Instance metadata service v1 still enabled",
  };
  return {
    id: `cld-${i + 1}`,
    provider,
    service,
    resourceName: `${provider}-${service}-${100 + i}`,
    region: pick(["eu-west-1", "eu-central-1", "us-east-1", "westeurope", "europe-west4"]),
    accountLabel: pick(["northwind-prod", "northwind-staging", "northwind-data", "northwind-sandbox"]),
    severity: sev,
    status: i % 6 === 0 ? "resolved" : i % 4 === 0 ? "triaged" : "open",
    benchmark: pick(["CIS 1.5", "CIS 2.0", "NIST 800-53", "SOC 2 CC6.1", "PCI DSS 4.0"]),
    title: titles[service],
    createdAt: iso(int(5, 150)),
    updatedAt: iso(int(0, 7)),
  };
});

/* ------------------------------------------------------------- containers */

export const containerFindings: ContainerFinding[] = Array.from({ length: 20 }, (_, i) => {
  const surface = (["docker", "image", "compose", "kubernetes", "helm", "registry"] as const)[i % 6];
  const sev = weightedSeverity();
  const images = ["atlas-api", "nimbus-web", "vault-idp", "helios-etl", "sentinel-edge"];
  const image = images[i % images.length];
  return {
    id: `ctr-${i + 1}`,
    surface,
    imageName: image,
    imageTag: `2026.7.${(i % 6) + 1}`,
    registry: "registry.northwind.io",
    digest: `sha256:${Array.from({ length: 12 }, () => "0123456789abcdef"[int(0, 15)]).join("")}`,
    baseImage: pick(["alpine:3.20", "mcr.microsoft.com/dotnet/aspnet:9.0", "node:22-slim", "debian:bookworm-slim"]),
    severity: sev,
    status: i % 7 === 0 ? "resolved" : "open",
    title: pick([
      "Vulnerable OS package in base layer",
      "Container runs as root",
      "Writable root filesystem",
      "Privilege escalation permitted by security context",
      "Default service account token mounted",
      "Image not signed",
      "Secret material baked into image layer",
    ]),
    layer: `layer ${int(2, 11)}/${int(12, 18)}`,
    createdAt: iso(int(2, 90)),
    updatedAt: iso(int(0, 6)),
  };
});

/* -------------------------------------------------------------- compliance */

export const complianceFrameworks: ComplianceFramework[] = [
  { id: "cmp-owasp", standard: "owasp", name: "OWASP Top 10", version: "2021", description: "Application security risk categories for web applications.", controlsTotal: 10, controlsPassed: 5, controlsFailed: 3, controlsPartial: 2, coverage: 62, status: "at-risk", lastAssessedAt: iso(1) },
  { id: "cmp-owasp-api", standard: "owasp", name: "OWASP API Security Top 10", version: "2023", description: "Risk categories specific to API surfaces.", controlsTotal: 10, controlsPassed: 4, controlsFailed: 4, controlsPartial: 2, coverage: 54, status: "non-compliant", lastAssessedAt: iso(1) },
  { id: "cmp-nist", standard: "nist", name: "NIST SP 800-53", version: "Rev. 5", description: "Security and privacy controls for information systems.", controlsTotal: 78, controlsPassed: 61, controlsFailed: 9, controlsPartial: 8, coverage: 79, status: "at-risk", lastAssessedAt: iso(4) },
  { id: "cmp-iso", standard: "iso-27001", name: "ISO/IEC 27001", version: "2022", description: "Information security management system requirements.", controlsTotal: 93, controlsPassed: 80, controlsFailed: 5, controlsPartial: 8, coverage: 86, status: "compliant", lastAssessedAt: iso(9) },
  { id: "cmp-soc2", standard: "soc-2", name: "SOC 2 Type II", version: "TSC 2017", description: "Trust services criteria for security, availability and confidentiality.", controlsTotal: 64, controlsPassed: 57, controlsFailed: 3, controlsPartial: 4, coverage: 89, status: "compliant", lastAssessedAt: iso(6) },
  { id: "cmp-pci", standard: "pci-dss", name: "PCI DSS", version: "4.0", description: "Payment card industry data security standard.", controlsTotal: 41, controlsPassed: 30, controlsFailed: 7, controlsPartial: 4, coverage: 73, status: "at-risk", lastAssessedAt: iso(3) },
  { id: "cmp-gdpr", standard: "gdpr", name: "GDPR", version: "2016/679", description: "Data protection obligations for personal data processing.", controlsTotal: 28, controlsPassed: 24, controlsFailed: 2, controlsPartial: 2, coverage: 86, status: "compliant", lastAssessedAt: iso(14) },
];

const owaspControls = [
  ["A01:2021", "Broken Access Control"],
  ["A02:2021", "Cryptographic Failures"],
  ["A03:2021", "Injection"],
  ["A04:2021", "Insecure Design"],
  ["A05:2021", "Security Misconfiguration"],
  ["A06:2021", "Vulnerable and Outdated Components"],
  ["A07:2021", "Identification and Authentication Failures"],
  ["A08:2021", "Software and Data Integrity Failures"],
  ["A09:2021", "Security Logging and Monitoring Failures"],
  ["A10:2021", "Server-Side Request Forgery"],
];

export const complianceControls: ComplianceControl[] = complianceFrameworks.flatMap((fw) => {
  const count = fw.standard === "owasp" ? 10 : Math.min(24, fw.controlsTotal);
  return Array.from({ length: count }, (_, i) => {
    const owasp = owaspControls[i % owaspControls.length];
    const matching = vulnerabilities.filter((v) => v.owasp === owasp[0]).map((v) => v.key);
    const status: ComplianceControl["status"] = matching.length > 2 ? "failed" : matching.length > 0 ? "partial" : i % 9 === 0 ? "not-applicable" : "passed";
    return {
      id: `${fw.id}-c${i + 1}`,
      frameworkId: fw.id,
      code: fw.standard === "owasp" ? owasp[0] : `${fw.name.split(" ")[0].toUpperCase()}-${String(i + 1).padStart(2, "0")}`,
      title: fw.standard === "owasp" ? owasp[1] : pick(["Access enforcement", "Audit record generation", "Encryption in transit", "Vulnerability monitoring", "Configuration baseline", "Incident response", "Least privilege", "Boundary protection"]),
      description: `Control requires demonstrable evidence for ${fw.name} ${fw.version} across in-scope production assets.`,
      status,
      severity: status === "failed" ? "high" : status === "partial" ? "medium" : "low",
      findingKeys: matching.slice(0, 4),
      owner: securityOwners[i % securityOwners.length],
    };
  });
});

/* ---------------------------------------------------------------- policies */

export const policies: SecurityPolicy[] = [
  { id: "pol-1", name: "Block critical findings at release gate", description: "Prevents promotion of any build with an unresolved critical finding.", domain: "web", enforcement: "block", severity: "critical", standards: ["owasp", "soc-2"], enabled: true, appliesTo: ["All production projects"], violations: 3 },
  { id: "pol-2", name: "No hardcoded secrets in source control", description: "Fails the pipeline when a verified secret is detected in a commit.", domain: "secrets", enforcement: "block", severity: "critical", standards: ["iso-27001", "pci-dss"], enabled: true, appliesTo: ["All repositories"], violations: 4 },
  { id: "pol-3", name: "Dependencies must be free of high CVEs", description: "Warns on any direct dependency with a high or critical advisory.", domain: "dependency", enforcement: "warn", severity: "high", standards: ["nist", "owasp"], enabled: true, appliesTo: ["Backend services"], violations: 7 },
  { id: "pol-4", name: "TLS 1.2 minimum on public endpoints", description: "Monitors negotiated protocol versions on internet-facing hosts.", domain: "configuration", enforcement: "warn", severity: "high", standards: ["pci-dss"], enabled: true, appliesTo: ["Public endpoints"], violations: 2 },
  { id: "pol-5", name: "Containers must run as non-root", description: "Blocks admission of workloads without a non-root security context.", domain: "container", enforcement: "block", severity: "high", standards: ["nist", "soc-2"], enabled: true, appliesTo: ["Kubernetes clusters"], violations: 5 },
  { id: "pol-6", name: "No public cloud storage buckets", description: "Monitors object storage for anonymous access grants.", domain: "cloud", enforcement: "monitor", severity: "critical", standards: ["iso-27001", "gdpr"], enabled: true, appliesTo: ["AWS, Azure, GCP"], violations: 1 },
  { id: "pol-7", name: "MFA required for privileged principals", description: "Monitors identity providers for privileged accounts without MFA.", domain: "authentication", enforcement: "monitor", severity: "high", standards: ["soc-2", "nist"], enabled: false, appliesTo: ["Identity providers"], violations: 2 },
  { id: "pol-8", name: "Authorization tests required on mutating routes", description: "Warns when a mutating endpoint has no authorization contract test.", domain: "authorization", enforcement: "warn", severity: "medium", standards: ["owasp"], enabled: true, appliesTo: ["All APIs"], violations: 6 },
].map((p, i) => ({ ...p, createdAt: iso(200 + i), updatedAt: iso(i) })) as SecurityPolicy[];

export const severityRules: SeverityRule[] = [
  { id: "sr-1", name: "CVSS 9.0+ is critical", condition: "cvss >= 9.0", resultSeverity: "critical", enabled: true },
  { id: "sr-2", name: "Internet-exposed auth bypass is critical", condition: "exposure == public AND category == authentication-bypass", resultSeverity: "critical", enabled: true },
  { id: "sr-3", name: "Verified secret is critical", condition: "domain == secrets AND verified == true", resultSeverity: "critical", enabled: true },
  { id: "sr-4", name: "Non-production downgrade", condition: "environment != production", resultSeverity: "medium", enabled: true },
  { id: "sr-5", name: "Informational headers are low", condition: "domain == configuration AND group == headers", resultSeverity: "low", enabled: false },
];

export const riskMatrix = (["rare", "unlikely", "possible", "likely", "almost-certain"] as const).flatMap((likelihood, li) =>
  (["negligible", "minor", "moderate", "major", "severe"] as const).map((impact, ii) => {
    const score = (li + 1) * (ii + 1);
    const severity: Severity = score >= 16 ? "critical" : score >= 10 ? "high" : score >= 5 ? "medium" : "low";
    return { likelihood, impact, severity };
  }),
);

/* ------------------------------------------------------------- remediation */

export const remediationTasks: RemediationTask[] = vulnerabilities
  .filter((v) => v.status !== "ignored")
  .map((v, i) => {
    const done = v.remediation.verification.filter((x) => x.done).length;
    return {
      id: `rem-${i + 1}`,
      findingId: v.id,
      findingKey: v.key,
      title: v.title,
      severity: v.severity,
      status: v.status,
      assignee: v.assignee,
      effort: v.remediation.effort,
      dueAt: iso(-int(1, 30)),
      progress: Math.round((done / v.remediation.verification.length) * 100),
      slaBreached: v.severity === "critical" && v.status !== "resolved" && i % 3 === 0,
      checklist: v.remediation.verification.map((x) => ({ id: x.id, label: x.label, done: x.done })),
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
    };
  });

/* -------------------------------------------------------------- exceptions */

export const exceptions: SecurityException[] = vulnerabilities.slice(0, 9).map((v, i) => ({
  id: `exc-${i + 1}`,
  findingId: v.id,
  findingKey: v.key,
  title: v.title,
  severity: v.severity,
  reason: pick(["Compensating control in place", "Vendor fix pending", "Accepted business risk", "False positive under review", "Scheduled for decommission"]),
  justification: `The affected component on ${v.assetName} is behind an authenticated network boundary and is scheduled for replacement in the ${securityProjects[i % securityProjects.length].name} roadmap.`,
  requestedBy: securityOwners[i % securityOwners.length],
  approver: securityOwners[(i + 4) % securityOwners.length],
  status: (i % 4 === 0 ? "pending" : i % 4 === 1 ? "approved" : i % 4 === 2 ? "rejected" : "expired") as SecurityException["status"],
  expiresAt: iso(-int(10, 180)),
  compensatingControls: ["WAF virtual patch deployed", "Enhanced monitoring alert configured", "Access restricted to VPN range"].slice(0, (i % 3) + 1),
  auditTrail: [
    { id: `exc-${i}-t1`, at: iso(int(20, 60)), actor: securityOwners[i % securityOwners.length], action: "Requested", detail: "Exception submitted with business justification." },
    { id: `exc-${i}-t2`, at: iso(int(1, 19)), actor: securityOwners[(i + 4) % securityOwners.length], action: "Reviewed", detail: "Compensating controls verified by AppSec." },
  ],
  createdAt: iso(int(20, 60)),
  updatedAt: iso(int(0, 5)),
}));

/* ----------------------------------------------------------------- reports */

export const securityReports: SecurityReportDefinition[] = [
  { id: "rep-1", name: "Executive security summary — July 2026", kind: "executive", format: "pdf" },
  { id: "rep-2", name: "Technical findings report — Atlas Payments API", kind: "technical", format: "pdf" },
  { id: "rep-3", name: "PCI DSS 4.0 evidence pack", kind: "compliance", format: "pdf" },
  { id: "rep-4", name: "OWASP Top 10 coverage report", kind: "owasp", format: "xlsx" },
  { id: "rep-5", name: "CWE distribution export", kind: "cwe", format: "csv" },
  { id: "rep-6", name: "CVSS severity breakdown", kind: "cvss", format: "xlsx" },
  { id: "rep-7", name: "Asset risk register", kind: "asset", format: "csv" },
  { id: "rep-8", name: "SOC 2 quarterly control evidence", kind: "compliance", format: "pdf" },
].map((r, i) => ({
  ...r,
  period: { from: iso(30), to: iso(0) },
  status: (i === 0 ? "generating" : i === 7 ? "queued" : "ready") as SecurityReportDefinition["status"],
  sizeBytes: i === 0 || i === 7 ? undefined : int(120_000, 8_400_000),
  generatedBy: securityOwners[i % securityOwners.length],
  createdAt: iso(i + 1),
  updatedAt: iso(i),
})) as SecurityReportDefinition[];

/* -------------------------------------------------------------- checks/ui */

const checkCatalog: Record<SecurityDomain, [string, string, Severity][]> = {
  web: [
    ["SQLI", "SQL injection (error, boolean, time-based)", "critical"],
    ["XSS", "Cross-site scripting (reflected, stored, DOM)", "high"],
    ["CSRF", "Cross-site request forgery", "high"],
    ["SSRF", "Server-side request forgery", "critical"],
    ["XXE", "XML external entity processing", "high"],
    ["RCE", "Remote code execution vectors", "critical"],
    ["LFI", "Local file inclusion and path traversal", "high"],
    ["REDIR", "Open redirect", "medium"],
    ["UPLOAD", "Unrestricted file upload", "high"],
    ["CLICKJACK", "Clickjacking and UI redress", "medium"],
  ],
  api: [
    ["BOLA", "Broken object level authorization", "critical"],
    ["BFLA", "Broken function level authorization", "critical"],
    ["MASSASSIGN", "Mass assignment", "high"],
    ["RATELIMIT", "Missing rate limiting", "medium"],
    ["DATAEXPOSE", "Excessive data exposure", "high"],
    ["GRAPHQL", "GraphQL introspection and depth abuse", "medium"],
    ["SWAGGER", "Exposed API documentation", "low"],
    ["VERSIONING", "Deprecated API version still served", "medium"],
  ],
  authentication: [
    ["SESSION", "Session management weaknesses", "high"],
    ["PWDPOLICY", "Password policy strength", "medium"],
    ["MFA", "Multi-factor authentication bypass", "critical"],
    ["JWT", "JWT validation weaknesses", "high"],
    ["BRUTE", "Brute force protection", "high"],
    ["OAUTH", "OAuth and OIDC flow validation", "high"],
    ["RESET", "Password reset flow abuse", "high"],
  ],
  authorization: [
    ["RBAC", "Role-based access control enforcement", "critical"],
    ["PRIVESC", "Privilege escalation paths", "critical"],
    ["IDOR", "Insecure direct object references", "high"],
    ["TENANT", "Multi-tenancy isolation", "critical"],
    ["FUNCACL", "Function-level access control", "high"],
  ],
  dependency: [
    ["CVE", "Known CVE matching against SBOM", "critical"],
    ["OUTDATED", "Outdated package detection", "medium"],
    ["LICENSE", "License compliance risk", "low"],
    ["TRANSITIVE", "Transitive dependency analysis", "high"],
    ["TYPOSQUAT", "Typosquatting and namespace confusion", "high"],
  ],
  secrets: [
    ["APIKEY", "API key detection", "critical"],
    ["PRIVKEY", "Private key detection", "critical"],
    ["JWTSECRET", "JWT signing secret detection", "critical"],
    ["PASSWORD", "Hardcoded password detection", "high"],
    ["ENTROPY", "High-entropy string analysis", "medium"],
    ["HISTORY", "Git history secret scanning", "high"],
  ],
  configuration: [
    ["HEADERS", "Security header baseline", "medium"],
    ["HTTPS", "HTTPS enforcement and redirects", "high"],
    ["TLS", "TLS protocol and cipher review", "high"],
    ["COOKIES", "Cookie attribute review", "medium"],
    ["CORS", "CORS policy review", "high"],
    ["CSP", "Content Security Policy review", "medium"],
    ["HSTS", "HSTS configuration", "medium"],
  ],
  cloud: [
    ["IAM", "IAM policy least privilege", "critical"],
    ["STORAGE", "Object storage exposure", "critical"],
    ["KEYVAULT", "Secret rotation and vault policy", "medium"],
    ["NETWORK", "Security group and firewall rules", "critical"],
    ["IDENTITY", "Privileged identity protection", "high"],
    ["LOGGING", "Audit logging coverage", "medium"],
  ],
  container: [
    ["IMAGE", "Image layer vulnerability scan", "high"],
    ["DOCKERFILE", "Dockerfile hardening review", "high"],
    ["COMPOSE", "Compose file security review", "medium"],
    ["K8S", "Kubernetes manifest and PSS review", "critical"],
    ["HELM", "Helm chart values review", "medium"],
    ["REGISTRY", "Registry signing and access control", "medium"],
  ],
  network: [
    ["PORTS", "Exposed port enumeration", "high"],
    ["PROTO", "Insecure protocol detection", "high"],
    ["DNS", "DNS hygiene and takeover risk", "critical"],
    ["CERT", "Certificate validity and chain review", "medium"],
    ["FIREWALL", "Perimeter rule review", "high"],
  ],
};

export const securityChecks: SecurityCheck[] = Object.entries(checkCatalog).flatMap(([domain, entries]) =>
  entries.map(([code, name, severity], i) => {
    const d = domain as SecurityDomain;
    const related = vulnerabilities.filter((v) => v.domain === d);
    return {
      id: `chk-${d}-${code.toLowerCase()}`,
      code,
      name,
      description: `Automated ${name.toLowerCase()} assessment executed by the ${d}-analyzer engine.`,
      domain: d,
      category: name.split(" ")[0],
      severity,
      owasp: related[i % Math.max(1, related.length)]?.owasp,
      cwe: related[i % Math.max(1, related.length)]?.cwe,
      enabled: i % 11 !== 5,
      findings: related.filter((_, ri) => ri % entries.length === i).length + (i % 3),
      coverage: 55 + ((i * 13) % 45),
      lastRunAt: iso(int(0, 6), int(0, 20)),
    };
  }),
);

export const apiSpecs = [
  { id: "spec-1", name: "Atlas Payments API v2", kind: "openapi" as const, endpoints: 148, covered: 131, issues: 9 },
  { id: "spec-2", name: "Vault Identity OIDC", kind: "rest" as const, endpoints: 42, covered: 42, issues: 4 },
  { id: "spec-3", name: "Nimbus Console BFF", kind: "graphql" as const, endpoints: 76, covered: 51, issues: 6 },
  { id: "spec-4", name: "Helios Ingestion", kind: "grpc" as const, endpoints: 23, covered: 14, issues: 2 },
  { id: "spec-5", name: "Partner Gateway v1 (legacy)", kind: "swagger" as const, endpoints: 61, covered: 22, issues: 11 },
];

/* -------------------------------------------------------------- dashboard */

export const riskTrend = dayLabels(30).map((date, i) => ({
  date,
  critical: Math.max(0, 9 + Math.round(Math.sin(i / 3) * 3) - Math.floor(i / 9)),
  high: 22 + Math.round(Math.cos(i / 4) * 6),
  medium: 41 + Math.round(Math.sin(i / 5) * 9),
  low: 33 + Math.round(Math.cos(i / 6) * 7),
  riskScore: 68 + Math.round(Math.sin(i / 3.5) * 9) - Math.floor(i / 7),
}));

export const owaspBreakdown = owaspControls.map(([category, label]) => ({
  category,
  label,
  count: vulnerabilities.filter((v) => v.owasp === category).length + int(1, 6),
}));

export const cvssDistribution = [
  { bucket: "0.1–3.9", count: vulnerabilities.filter((v) => v.cvssScore < 4).length + 6 },
  { bucket: "4.0–6.9", count: vulnerabilities.filter((v) => v.cvssScore >= 4 && v.cvssScore < 7).length + 11 },
  { bucket: "7.0–8.9", count: vulnerabilities.filter((v) => v.cvssScore >= 7 && v.cvssScore < 9).length + 8 },
  { bucket: "9.0–10.0", count: vulnerabilities.filter((v) => v.cvssScore >= 9).length + 3 },
];

export const securityActivities = Array.from({ length: 10 }, (_, i) => ({
  id: `act-${i + 1}`,
  actor: securityOwners[i % securityOwners.length],
  action: pick(["triaged", "resolved", "assigned", "reopened", "requested an exception for", "approved the fix for"]),
  target: vulnerabilities[i % vulnerabilities.length].key,
  createdAt: iso(0, i * 3 + 1),
}));
