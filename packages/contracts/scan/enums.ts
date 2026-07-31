/** Scan module — domain-specific enums (not covered by ../common). */

/** Discriminates the underlying analyzer family behind a generic Scan aggregate. */
export const ScanKind = {
  SecurityScan: "security-scan",
  SeoAudit: "seo-audit",
} as const;
export type ScanKind = (typeof ScanKind)[keyof typeof ScanKind];

export const ScanProfileKind = {
  Quick: "quick",
  Full: "full",
  Scheduled: "scheduled",
  Custom: "custom",
} as const;
export type ScanProfileKind = (typeof ScanProfileKind)[keyof typeof ScanProfileKind];

export const ScanScope = {
  FullSite: "full-site",
  Section: "section",
  SinglePage: "single-page",
  Sitemap: "sitemap",
} as const;
export type ScanScope = (typeof ScanScope)[keyof typeof ScanScope];

export const ScanTargetType = {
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
  Url: "url",
} as const;
export type ScanTargetType = (typeof ScanTargetType)[keyof typeof ScanTargetType];

export const ScanArtifactKind = {
  Sarif: "sarif",
  Har: "har",
  Screenshot: "screenshot",
  Log: "log",
  Sbom: "sbom",
  Report: "report",
} as const;
export type ScanArtifactKind = (typeof ScanArtifactKind)[keyof typeof ScanArtifactKind];
