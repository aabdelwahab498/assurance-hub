/** Security module — domain-specific enums (not covered by ../common). */

export const SecurityDomain = {
  Web: "web",
  Api: "api",
  Authentication: "authentication",
  Authorization: "authorization",
  Dependency: "dependency",
  Secrets: "secrets",
  Configuration: "configuration",
  Cloud: "cloud",
  Container: "container",
  Network: "network",
} as const;
export type SecurityDomain = (typeof SecurityDomain)[keyof typeof SecurityDomain];

export const AssetType = {
  Project: "project",
  Repository: "repository",
  Domain: "domain",
  Subdomain: "subdomain",
  Server: "server",
  Container: "container",
  CloudResource: "cloud-resource",
  Api: "api",
  Application: "application",
  MobileApp: "mobile-app",
  DesktopApp: "desktop-app",
} as const;
export type AssetType = (typeof AssetType)[keyof typeof AssetType];

export const ExposureLevel = {
  Public: "public",
  Partner: "partner",
  Internal: "internal",
  Private: "private",
} as const;
export type ExposureLevel = (typeof ExposureLevel)[keyof typeof ExposureLevel];

export const SurfaceKind = {
  Domain: "domain",
  Subdomain: "subdomain",
  Port: "port",
  Service: "service",
  Certificate: "certificate",
  Dns: "dns",
  Technology: "technology",
} as const;
export type SurfaceKind = (typeof SurfaceKind)[keyof typeof SurfaceKind];

export const ScanProfileKind = {
  Quick: "quick",
  Full: "full",
  Scheduled: "scheduled",
  Custom: "custom",
} as const;
export type ScanProfileKind = (typeof ScanProfileKind)[keyof typeof ScanProfileKind];

export const EvidenceKind = {
  HttpRequest: "http-request",
  HttpResponse: "http-response",
  Headers: "headers",
  Payload: "payload",
  Screenshot: "screenshot",
  Log: "log",
  StackTrace: "stack-trace",
  File: "file",
} as const;
export type EvidenceKind = (typeof EvidenceKind)[keyof typeof EvidenceKind];

export const ComplianceStandard = {
  Owasp: "owasp",
  Cwe: "cwe",
  Cvss: "cvss",
  Mitre: "mitre",
  Nist: "nist",
  Iso27001: "iso-27001",
  Soc2: "soc-2",
  PciDss: "pci-dss",
  Gdpr: "gdpr",
} as const;
export type ComplianceStandard = (typeof ComplianceStandard)[keyof typeof ComplianceStandard];

export const PolicyEnforcement = {
  Block: "block",
  Warn: "warn",
  Monitor: "monitor",
} as const;
export type PolicyEnforcement = (typeof PolicyEnforcement)[keyof typeof PolicyEnforcement];

export const VulnRevealerMode = {
  StaticCode: "static-code",
  PassiveWebApi: "passive-web-api",
  HybridSafe: "hybrid-safe",
  Reverify: "reverify",
} as const;
export type VulnRevealerMode = (typeof VulnRevealerMode)[keyof typeof VulnRevealerMode];

export const VerificationState = {
  Unverified: "unverified",
  Pending: "pending",
  Passed: "passed",
  Failed: "failed",
  NeedsReview: "needs-review",
} as const;
export type VerificationState = (typeof VerificationState)[keyof typeof VerificationState];
