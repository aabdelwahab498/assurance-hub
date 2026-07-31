/**
 * Deterministic AI Security Intelligence reference dataset.
 *
 * Pure data generation — no business logic. Every record satisfies a contract
 * declared in `./types`, so replacing this module with API responses is a
 * drop-in change for the service adapters in `./index.ts`.
 */
import type { ApprovalStatus, Priority, RiskLevel, Severity } from "@/shared/enums";
import type {
  AiActivity,
  AiEvidence,
  AiFinding,
  AiInvestigation,
  AiInvestigationDetail,
  AiNote,
  AiRecommendation,
  AiReference,
  AiReportDefinition,
  AiSettings,
  AiTimelineEvent,
  AttackChain,
  AttackChainStage,
  ConfidenceBand,
  ConfidenceScore,
  InvestigationStatus,
  KnowledgeArticle,
  KnowledgeSource,
  RemediationPlan,
  RootCauseAnalysis,
  RootCauseNode,
  ThreatModel,
  VerificationItem,
} from "./types";

/* --------------------------------------------------------------- helpers */

const NOW = Date.UTC(2026, 6, 31, 3, 0, 0);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry(20260731);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hourOffset = 0) =>
  new Date(NOW - daysAgo * 86400000 - hourOffset * 3600000).toISOString();
const dayLabels = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    new Date(NOW - (n - 1 - i) * 86400000).toISOString().slice(0, 10),
  );

export function confidenceBand(value: number): ConfidenceBand {
  if (value >= 90) return "very-high";
  if (value >= 75) return "high";
  if (value >= 55) return "moderate";
  return "low";
}

function confidence(value: number, rationale?: string): ConfidenceScore {
  return {
    value,
    band: confidenceBand(value),
    rationale,
    modelId: pick(["asp-secure-reasoner-v3", "asp-triage-v2", "asp-remediation-v2"]),
  };
}

const severities: Severity[] = ["critical", "high", "medium", "low"];
const risks: RiskLevel[] = ["critical", "high", "moderate", "low"];
const priorities: Priority[] = ["critical", "high", "medium", "low"];
const statuses: InvestigationStatus[] = [
  "queued",
  "analyzing",
  "awaiting-review",
  "in-remediation",
  "verifying",
  "resolved",
  "dismissed",
];

const projects = [
  { id: "prj-payments", name: "Payments Platform", repo: "acme/payments-api" },
  { id: "prj-identity", name: "Identity Service", repo: "acme/identity-core" },
  { id: "prj-portal", name: "Customer Portal", repo: "acme/portal-web" },
  { id: "prj-ledger", name: "Ledger Engine", repo: "acme/ledger-engine" },
  { id: "prj-mobile", name: "Mobile Banking", repo: "acme/mobile-app" },
  { id: "prj-infra", name: "Platform Infrastructure", repo: "acme/infra-terraform" },
];

const people = [
  "Amelia Hart",
  "Noah Bergstrom",
  "Priya Raghavan",
  "Lukas Meyer",
  "Sofia Ricci",
  "Daniel Okonkwo",
  "Hannah Lindqvist",
  "Marco Duarte",
];

const findingCatalog = [
  { title: "Reflected XSS in transaction search", category: "Injection", cwe: "CWE-79", owasp: "A03:2021" },
  { title: "Broken object-level authorization on /accounts", category: "Access Control", cwe: "CWE-639", owasp: "A01:2021" },
  { title: "JWT signature verification bypass", category: "Authentication", cwe: "CWE-347", owasp: "A07:2021" },
  { title: "SQL injection in reporting filter", category: "Injection", cwe: "CWE-89", owasp: "A03:2021" },
  { title: "Hardcoded HMAC secret in build pipeline", category: "Secrets", cwe: "CWE-798", owasp: "A02:2021" },
  { title: "Server-side request forgery in webhook relay", category: "SSRF", cwe: "CWE-918", owasp: "A10:2021" },
  { title: "Insecure deserialization in job queue", category: "Deserialization", cwe: "CWE-502", owasp: "A08:2021" },
  { title: "Public S3 bucket exposing statement PDFs", category: "Cloud Posture", cwe: "CWE-732", owasp: "A05:2021" },
  { title: "Outdated OpenSSL in container base image", category: "Dependencies", cwe: "CWE-1104", owasp: "A06:2021" },
  { title: "Missing rate limiting on OTP verification", category: "Rate Limiting", cwe: "CWE-307", owasp: "A07:2021" },
  { title: "Privilege escalation via role claim injection", category: "Access Control", cwe: "CWE-269", owasp: "A01:2021" },
  { title: "Sensitive data logged in payment callbacks", category: "Data Exposure", cwe: "CWE-532", owasp: "A09:2021" },
];

const referenceCatalog: AiReference[] = [
  { id: "ref-owasp-a01", source: "owasp", code: "A01:2021", title: "Broken Access Control", url: "https://owasp.org/Top10/A01_2021-Broken_Access_Control/", summary: "Restrictions on authenticated users are not properly enforced." },
  { id: "ref-owasp-a03", source: "owasp", code: "A03:2021", title: "Injection", url: "https://owasp.org/Top10/A03_2021-Injection/", summary: "Untrusted data is sent to an interpreter as part of a command or query." },
  { id: "ref-cwe-79", source: "cwe", code: "CWE-79", title: "Improper Neutralization of Input During Web Page Generation", url: "https://cwe.mitre.org/data/definitions/79.html" },
  { id: "ref-cwe-89", source: "cwe", code: "CWE-89", title: "SQL Injection", url: "https://cwe.mitre.org/data/definitions/89.html" },
  { id: "ref-cwe-347", source: "cwe", code: "CWE-347", title: "Improper Verification of Cryptographic Signature", url: "https://cwe.mitre.org/data/definitions/347.html" },
  { id: "ref-cvss-31", source: "cvss", code: "CVSS 3.1", title: "Common Vulnerability Scoring System Specification", url: "https://www.first.org/cvss/v3.1/specification-document" },
  { id: "ref-mitre-t1190", source: "mitre", code: "T1190", title: "Exploit Public-Facing Application", url: "https://attack.mitre.org/techniques/T1190/" },
  { id: "ref-nist-80053", source: "nist", code: "SP 800-53 AC-3", title: "Access Enforcement", url: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final" },
  { id: "ref-cis-docker", source: "cis", code: "CIS Docker 4.1", title: "Ensure a user for the container has been created" },
  { id: "ref-policy-sec12", source: "internal-policy", code: "SEC-12", title: "Secrets must never be committed to source control" },
  { id: "ref-bp-input", source: "best-practice", code: "BP-INPUT-01", title: "Validate and encode all untrusted input at trust boundaries" },
];

/* -------------------------------------------------------- investigations */

function verification(prefix: string, labels: string[]): VerificationItem[] {
  return labels.map((label, i) => ({
    id: `${prefix}-v${i + 1}`,
    label,
    done: rnd() > 0.55,
    owner: pick(people),
  }));
}

export const investigations: AiInvestigation[] = Array.from({ length: 56 }, (_, i) => {
  const project = projects[i % projects.length];
  const finding = findingCatalog[i % findingCatalog.length];
  const severity = severities[Math.min(3, Math.floor(rnd() * 4))];
  const conf = int(48, 98);
  const created = int(1, 60);
  return {
    id: `inv-${String(i + 1).padStart(3, "0")}`,
    key: `AI-${1200 + i}`,
    title: finding.title,
    summary: `Model-assisted analysis of ${finding.title.toLowerCase()} in ${project.name}. The reasoning chain correlated scanner output, runtime evidence and repository history to determine exploitability and blast radius.`,
    status: statuses[i % statuses.length],
    priority: priorities[Math.min(3, Math.floor(rnd() * 4))],
    severity,
    risk: risks[Math.min(3, Math.floor(rnd() * 4))],
    confidence: confidence(conf, "Cross-validated against runtime evidence and static analysis."),
    projectId: project.id,
    projectName: project.name,
    repository: project.repo,
    findingId: `vuln-${String(i + 1).padStart(3, "0")}`,
    findingKey: `SEC-${3400 + i}`,
    findingTitle: finding.title,
    assignedTo: rnd() > 0.18 ? pick(people) : undefined,
    reviewers: [pick(people), pick(people)],
    pinned: i % 11 === 0,
    falsePositiveLikelihood: Math.max(1, 100 - conf - int(0, 12)),
    tags: [finding.category, finding.cwe, finding.owasp],
    affectedAssetIds: [`ast-${100 + i}`, `ast-${200 + i}`],
    slaDueAt: iso(-int(1, 20)),
    createdAt: iso(created),
    createdBy: "AI Triage Engine",
    updatedAt: iso(Math.max(0, created - int(0, 6))),
    updatedBy: pick(people),
  } satisfies AiInvestigation;
});

const noteBank = [
  "Confirmed reproduction against the staging environment; payload requires an authenticated low-privilege session.",
  "Business analysis flags this as revenue-impacting because the affected endpoint backs the checkout flow.",
  "Suggest bundling this with the authorization middleware refactor already scheduled for the next sprint.",
  "Model confidence dropped after the last dependency upgrade; re-run analysis once the patch lands.",
];

export const investigationDetails: Record<string, AiInvestigationDetail> = Object.fromEntries(
  investigations.map((inv, i) => {
    const notes: AiNote[] = Array.from({ length: int(2, 4) }, (_, n) => ({
      id: `${inv.id}-note-${n}`,
      author: pick(people),
      role: pick(["security", "developer", "reviewer", "ai"] as const),
      body: noteBank[(i + n) % noteBank.length],
      createdAt: iso(int(1, 20), int(0, 20)),
    }));
    const detail: AiInvestigationDetail = {
      investigation: inv,
      technicalAnalysis: `The vulnerable path originates in the request handler for \`${inv.repository.split("/")[1]}\`, where user-controlled input reaches a trust-sensitive sink without normalisation. Data-flow reconstruction shows ${int(3, 9)} intermediate frames between the entry point and the sink, none of which apply contextual encoding or an authorization predicate. Runtime evidence captured during the last dynamic scan confirms the sink is reachable with a low-privilege session token, which raises exploitability above the theoretical static rating.`,
      businessAnalysis: `Successful exploitation would expose ${int(2, 9)} downstream services and an estimated ${int(4, 120)}k customer records. The affected capability supports ${pick(["checkout", "onboarding", "statement delivery", "card issuance", "payout settlement"])}, so an incident would translate into direct revenue interruption plus regulatory notification obligations under ${pick(["PCI DSS 4.0", "GDPR Art. 33", "DORA", "SOC 2 CC7.3"])}.`,
      affectedAssets: Array.from({ length: int(2, 4) }, (_, a) => ({
        id: `ast-${100 + i + a}`,
        name: `${inv.projectName} · ${pick(["edge gateway", "core service", "worker pool", "read replica", "object store"])}`,
        type: pick(["application", "api", "container", "cloud-resource", "server"]),
        environment: pick(["production", "staging", "qa"]),
        risk: pick(risks),
      })),
      affectedComponents: Array.from({ length: int(3, 5) }, (_, c) => ({
        id: `${inv.id}-cmp-${c}`,
        name: pick(["TransactionController", "AuthMiddleware", "ReportBuilder", "WebhookRelay", "TokenValidator", "LedgerRepository"]),
        kind: pick(["service", "module", "endpoint", "dependency", "infrastructure", "datastore"] as const),
        path: `src/${pick(["api", "core", "workers", "adapters"])}/${pick(["transactions", "auth", "reports", "webhooks"])}.cs`,
        repository: inv.repository,
        owner: pick(people),
        severity: pick(severities),
      })),
      affectedApis: Array.from({ length: int(2, 4) }, (_, p) => ({
        id: `${inv.id}-api-${p}`,
        method: pick(["GET", "POST", "PUT", "PATCH", "DELETE"] as const),
        path: `/v1/${pick(["accounts", "transactions", "payouts", "statements", "sessions"])}/{id}`,
        service: inv.projectName,
        authenticated: rnd() > 0.25,
        exposure: pick(["public", "partner", "internal"] as const),
        severity: pick(severities),
      })),
      references: [referenceCatalog[i % referenceCatalog.length], referenceCatalog[(i + 3) % referenceCatalog.length], referenceCatalog[(i + 6) % referenceCatalog.length]],
      relatedInvestigationIds: [
        investigations[(i + 1) % investigations.length].id,
        investigations[(i + 7) % investigations.length].id,
        investigations[(i + 13) % investigations.length].id,
      ],
      notes,
    };
    return [inv.id, detail];
  }),
);

/* -------------------------------------------------------------- findings */

export const aiFindings: AiFinding[] = Array.from({ length: 72 }, (_, i) => {
  const finding = findingCatalog[i % findingCatalog.length];
  const project = projects[i % projects.length];
  const conf = int(35, 99);
  return {
    id: `aif-${String(i + 1).padStart(3, "0")}`,
    key: `AIF-${900 + i}`,
    title: finding.title,
    category: finding.category,
    severity: severities[Math.min(3, Math.floor(rnd() * 4))],
    status: pick(["open", "triaged", "in-progress", "resolved", "ignored"] as const),
    confidence: confidence(conf),
    falsePositive: conf < 45,
    detectedBy: pick(["Static Reasoner", "Runtime Correlator", "Dependency Graph", "Secret Sentinel", "Cloud Posture"]),
    projectName: project.name,
    location: `${project.repo}:src/${pick(["api", "core", "web"])}/${pick(["handlers", "services", "controllers"])}.cs:${int(20, 480)}`,
    investigationId: i < investigations.length ? investigations[i].id : undefined,
    createdAt: iso(int(1, 45)),
    updatedAt: iso(int(0, 10)),
  } satisfies AiFinding;
});

/* ---------------------------------------------------------- root causes */

function rootCauseTree(inv: AiInvestigation): RootCauseNode {
  return {
    id: `${inv.id}-rc`,
    stage: "finding",
    title: inv.title,
    detail: `Detected in ${inv.repository} and confirmed by correlated runtime evidence.`,
    severity: inv.severity,
    confidence: inv.confidence.value,
    children: [
      {
        id: `${inv.id}-rc-cause`,
        stage: "root-cause",
        title: pick([
          "Missing authorization predicate on the resource resolver",
          "Untrusted input flows into a template sink without contextual encoding",
          "Signature validation short-circuits when the algorithm header is absent",
          "Shared secret is materialised into the build image layer",
        ]),
        detail: "The defect is structural rather than incidental: the guard is implemented per-handler instead of at the pipeline boundary, so every new endpoint inherits the gap by default.",
        confidence: inv.confidence.value,
        children: [
          {
            id: `${inv.id}-rc-factors`,
            stage: "contributing-factor",
            title: "Contributing factors",
            detail: "Legacy handler copied as a template; no architectural test enforcing the guard; scanner suppression left in place after a prior triage.",
            children: [
              {
                id: `${inv.id}-rc-components`,
                stage: "affected-component",
                title: "Affected components",
                detail: "AuthMiddleware, TransactionController, ReportBuilder — all reachable from the public gateway.",
                children: [
                  {
                    id: `${inv.id}-rc-deps`,
                    stage: "affected-dependency",
                    title: "Affected dependencies",
                    detail: `${pick(["Newtonsoft.Json 12.0.3", "System.IdentityModel.Tokens.Jwt 6.8.0", "openssl 1.1.1k", "Microsoft.Data.SqlClient 4.1.0"])} participates in the vulnerable data flow.`,
                    children: [
                      {
                        id: `${inv.id}-rc-vector`,
                        stage: "attack-vector",
                        title: "Attack vector",
                        detail: "Network-adjacent, low complexity, requires a low-privilege authenticated session; no user interaction.",
                        severity: inv.severity,
                        children: [
                          {
                            id: `${inv.id}-rc-impact`,
                            stage: "business-impact",
                            title: "Business impact",
                            detail: "Customer data exposure with regulatory notification duty and direct interruption of a revenue-bearing flow.",
                            children: [
                              {
                                id: `${inv.id}-rc-strategy`,
                                stage: "recommended-strategy",
                                title: "Recommended strategy",
                                detail: "Move the guard to the request pipeline, add an architectural fitness test, then backfill handler-level coverage and re-scan.",
                                confidence: Math.min(99, inv.confidence.value + 3),
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

export const rootCauses: Record<string, RootCauseAnalysis> = Object.fromEntries(
  investigations.map((inv) => [
    inv.id,
    {
      id: `${inv.id}-rca`,
      investigationId: inv.id,
      generatedAt: iso(int(0, 8)),
      confidence: inv.confidence,
      summary: `Root cause traced to a structural control gap in ${inv.repository}; eight causal hops were reconstructed from finding to recommended strategy.`,
      root: rootCauseTree(inv),
    } satisfies RootCauseAnalysis,
  ]),
);

/* ---------------------------------------------------------- threat models */

export const threatModels: ThreatModel[] = projects.slice(0, 4).map((project, i) => {
  const actors = [
    { id: `${project.id}-actor-1`, name: "External opportunist", motivation: "Financial gain", capability: "moderate" as const, access: "external" as const },
    { id: `${project.id}-actor-2`, name: "Organised crime group", motivation: "Card data resale", capability: "high" as const, access: "external" as const },
    { id: `${project.id}-actor-3`, name: "Malicious insider", motivation: "Data exfiltration", capability: "moderate" as const, access: "privileged" as const },
    { id: `${project.id}-actor-4`, name: "Compromised partner", motivation: "Lateral access", capability: "low" as const, access: "partner" as const },
  ];
  const assets = ["Cardholder vault", "Session store", "Ledger database", "Statement archive", "Admin console"].map((name, a) => ({
    id: `${project.id}-asset-${a}`,
    name,
    classification: pick(["restricted", "confidential", "internal"]),
    risk: pick(risks),
  }));
  const threats = Array.from({ length: 10 }, (_, t) => ({
    id: `${project.id}-threat-${t}`,
    title: pick([
      "Token replay across trust boundary",
      "Tampering with settlement webhook payloads",
      "Enumeration of account identifiers",
      "Privileged console access without step-up auth",
      "Log injection masking exfiltration",
      "Denial of service via unbounded report query",
    ]),
    category: pick(["spoofing", "tampering", "repudiation", "information-disclosure", "denial-of-service", "elevation-of-privilege"] as const),
    likelihood: int(1, 5),
    impact: int(1, 5),
    risk: pick(risks),
    assetId: assets[t % assets.length].id,
    actorId: actors[t % actors.length].id,
    mitigated: rnd() > 0.45,
  }));
  return {
    id: `tm-${i + 1}`,
    name: `${project.name} threat model`,
    scope: `${project.repo} · production trust zone`,
    updatedAt: iso(int(1, 25)),
    assets,
    boundaries: [
      { id: `${project.id}-tb-1`, name: "Internet ↔ Edge gateway", description: "TLS termination, WAF and rate limiting.", zones: ["public", "dmz"], controls: ["WAF", "mTLS", "Rate limit"] },
      { id: `${project.id}-tb-2`, name: "Edge ↔ Core services", description: "Service mesh with workload identity.", zones: ["dmz", "core"], controls: ["SPIFFE identity", "Network policy"] },
      { id: `${project.id}-tb-3`, name: "Core ↔ Data plane", description: "Row-level access and field encryption.", zones: ["core", "data"], controls: ["RLS", "KMS envelope encryption"] },
    ],
    actors,
    threats,
    entryPoints: [
      { id: `${project.id}-ep-1`, name: "Public REST gateway", surface: "https://api.acme.io", authentication: "OAuth2 bearer", exposure: "public", risk: "high" },
      { id: `${project.id}-ep-2`, name: "Partner webhook receiver", surface: "/v1/webhooks/partner", authentication: "HMAC signature", exposure: "partner", risk: "moderate" },
      { id: `${project.id}-ep-3`, name: "Internal admin console", surface: "https://admin.internal", authentication: "SSO + WebAuthn", exposure: "internal", risk: "moderate" },
    ],
    mitigations: threats.slice(0, 6).map((threat, m) => ({
      id: `${project.id}-mit-${m}`,
      threatId: threat.id,
      title: pick(["Centralised authorization filter", "Signed and replay-protected webhooks", "Step-up authentication for privileged actions", "Structured log redaction", "Query cost governor"]),
      description: "Applied at the pipeline boundary so every current and future handler inherits the control.",
      controlFamily: pick(["Access Control", "Cryptography", "Monitoring", "Input Validation"]),
      status: pick(["planned", "in-progress", "implemented", "verified"] as const),
      effectiveness: int(45, 96),
      owner: pick(people),
    })),
    controls: [
      { id: `${project.id}-ctl-1`, name: "Access Enforcement", framework: "NIST 800-53 AC-3", coverage: int(55, 98), status: "effective" },
      { id: `${project.id}-ctl-2`, name: "Cryptographic Key Management", framework: "ISO 27001 A.10", coverage: int(40, 92), status: "partial" },
      { id: `${project.id}-ctl-3`, name: "Secure Logging", framework: "SOC 2 CC7.2", coverage: int(30, 88), status: "partial" },
      { id: `${project.id}-ctl-4`, name: "Vulnerability Management", framework: "PCI DSS 11.3", coverage: int(60, 99), status: "effective" },
      { id: `${project.id}-ctl-5`, name: "Third-party Risk", framework: "DORA Art. 28", coverage: int(20, 70), status: "gap" },
    ],
  } satisfies ThreatModel;
});

/* --------------------------------------------------------- attack chains */

const chainStages: AttackChainStage[] = [
  "initial-access",
  "execution",
  "persistence",
  "privilege-escalation",
  "defense-evasion",
  "credential-access",
  "discovery",
  "lateral-movement",
  "collection",
  "exfiltration",
  "impact",
];

const techniqueByStage: Record<AttackChainStage, { technique: string; mitreId: string }> = {
  "initial-access": { technique: "Exploit public-facing application", mitreId: "T1190" },
  execution: { technique: "Command and scripting interpreter", mitreId: "T1059" },
  persistence: { technique: "Valid accounts", mitreId: "T1078" },
  "privilege-escalation": { technique: "Abuse elevation control mechanism", mitreId: "T1548" },
  "defense-evasion": { technique: "Indicator removal on host", mitreId: "T1070" },
  "credential-access": { technique: "Unsecured credentials", mitreId: "T1552" },
  discovery: { technique: "Cloud service discovery", mitreId: "T1526" },
  "lateral-movement": { technique: "Use alternate authentication material", mitreId: "T1550" },
  collection: { technique: "Data from information repositories", mitreId: "T1213" },
  exfiltration: { technique: "Exfiltration over web service", mitreId: "T1567" },
  impact: { technique: "Data manipulation", mitreId: "T1565" },
};

export const attackChains: AttackChain[] = investigations.slice(0, 24).map((inv, i) => {
  const depth = int(5, 11);
  return {
    id: `chain-${String(i + 1).padStart(3, "0")}`,
    name: `${inv.title} — exploitation path`,
    investigationId: inv.id,
    summary: `Reconstructed ${depth}-stage path from initial access through to business impact, correlated against MITRE ATT&CK enterprise techniques.`,
    severity: inv.severity,
    risk: inv.risk,
    confidence: inv.confidence,
    steps: chainStages.slice(0, depth).map((stage, s) => ({
      id: `chain-${i}-step-${s}`,
      stage,
      technique: techniqueByStage[stage].technique,
      mitreId: techniqueByStage[stage].mitreId,
      description: `${techniqueByStage[stage].technique} observed against ${inv.projectName}; the model rated this hop as ${int(30, 95)}% plausible given the current control set.`,
      likelihood: int(25, 96),
      detected: rnd() > 0.4,
      blocked: rnd() > 0.7,
      evidenceIds: [`ev-${i}-${s}`],
    })),
    createdAt: iso(int(1, 30)),
    updatedAt: iso(int(0, 5)),
  } satisfies AttackChain;
});

/* ------------------------------------------------------ recommendations */

const approvals: ApprovalStatus[] = ["draft", "pending", "approved", "rejected"];

export const recommendations: AiRecommendation[] = investigations.map((inv, i) => ({
  id: `rec-${String(i + 1).padStart(3, "0")}`,
  investigationId: inv.id,
  title: `Remediate ${inv.title.toLowerCase()}`,
  recommendedFix:
    "Move the authorization/encoding guard into the request pipeline so it applies uniformly, then delete the per-handler duplicates. Add an architectural fitness test that fails the build when a handler bypasses the pipeline filter.",
  alternativeFix:
    "If the pipeline change is too invasive for the current release train, apply a scoped handler-level guard behind a feature flag and schedule the structural fix for the next hardening sprint.",
  complexity: pick(["trivial", "low", "moderate", "high", "very-high"] as const),
  estimatedHours: int(2, 64),
  priority: inv.priority,
  dependencies: [pick(["Auth pipeline refactor", "Contract test suite", "Terraform module bump", "Feature flag service"]), pick(["Staging soak window", "Partner regression sign-off"])],
  breakingChangeRisk: pick(risks),
  regressionRisk: pick(risks),
  verification: verification(`rec-${i}`, [
    "Reproduction request now returns 403 for a low-privilege session",
    "Architectural fitness test fails when the guard is bypassed",
    "Dynamic re-scan reports zero findings for the affected route",
    "Partner regression pack passes against staging",
  ]),
  references: [referenceCatalog[i % referenceCatalog.length], referenceCatalog[(i + 4) % referenceCatalog.length]],
  confidence: inv.confidence,
  approval: approvals[i % approvals.length],
  createdAt: iso(int(1, 30)),
  updatedAt: iso(int(0, 6)),
}));

/* ---------------------------------------------------------- remediation */

export const remediationPlans: RemediationPlan[] = investigations.slice(0, 32).map((inv, i) => ({
  id: `plan-${String(i + 1).padStart(3, "0")}`,
  investigationId: inv.id,
  title: `${inv.projectName} · ${inv.title}`,
  currentState: `The guard is implemented in ${int(2, 7)} handlers and missing in ${int(1, 5)}. A scanner suppression is still active on the affected route, which is why the gap survived two release cycles.`,
  recommendedActions: Array.from({ length: int(3, 5) }, (_, a) => ({
    id: `plan-${i}-act-${a}`,
    title: pick([
      "Introduce pipeline-level authorization filter",
      "Remove stale scanner suppression",
      "Backfill contract tests for the affected route",
      "Rotate the exposed credential and invalidate sessions",
      "Upgrade the vulnerable dependency and rebuild base image",
    ]),
    detail: "Owned by the service team with security review before merge; the change is behind a feature flag until the soak window completes.",
    owner: pick(people),
    priority: pick(priorities),
  })),
  implementationChecklist: verification(`plan-${i}-impl`, [
    "Pipeline filter merged behind flag",
    "Per-handler duplicates removed",
    "Suppression entry deleted from policy file",
    "Runbook and rollback documented",
  ]),
  testingChecklist: verification(`plan-${i}-test`, [
    "Unit tests for the guard predicate",
    "Integration test for the reproduction request",
    "Regression pack on staging",
    "Dynamic re-scan clean",
  ]),
  approval: approvals[(i + 2) % approvals.length],
  developerNotes: "Pipeline filter is straightforward, but two legacy handlers rely on the old per-handler context object; they need a small adapter first.",
  securityNotes: "Do not close until the dynamic re-scan is clean and the suppression entry is removed from the policy file.",
  verificationStatus: pick(["not-started", "in-progress", "passed", "failed"] as const),
  deploymentReadiness: int(15, 98),
  createdAt: iso(int(1, 28)),
  updatedAt: iso(int(0, 4)),
}));

/* --------------------------------------------------------------- knowledge */

const knowledgeSeeds: { source: KnowledgeSource; code: string; title: string; summary: string; tags: string[] }[] = [
  { source: "owasp", code: "A01:2021", title: "Broken Access Control", summary: "Enforce authorization at a single trusted boundary and deny by default.", tags: ["access-control", "top10"] },
  { source: "owasp", code: "A02:2021", title: "Cryptographic Failures", summary: "Classify data, encrypt in transit and at rest, and manage keys centrally.", tags: ["crypto", "top10"] },
  { source: "owasp", code: "A03:2021", title: "Injection", summary: "Use parameterised interfaces and contextual output encoding.", tags: ["injection", "top10"] },
  { source: "owasp", code: "A07:2021", title: "Identification and Authentication Failures", summary: "Harden session, credential and multi-factor flows against automation.", tags: ["auth", "top10"] },
  { source: "cwe", code: "CWE-79", title: "Cross-site Scripting", summary: "Neutralise input before it is placed into web page output.", tags: ["xss"] },
  { source: "cwe", code: "CWE-89", title: "SQL Injection", summary: "Separate code from data using parameterised queries.", tags: ["sqli"] },
  { source: "cwe", code: "CWE-798", title: "Use of Hard-coded Credentials", summary: "Externalise secrets into a managed vault with rotation.", tags: ["secrets"] },
  { source: "cvss", code: "CVSS 3.1", title: "Base, Temporal and Environmental Metrics", summary: "Score exploitability and impact consistently across the portfolio.", tags: ["scoring"] },
  { source: "mitre", code: "T1190", title: "Exploit Public-Facing Application", summary: "Initial access technique targeting internet-reachable services.", tags: ["attack", "initial-access"] },
  { source: "mitre", code: "T1552", title: "Unsecured Credentials", summary: "Credential access from files, repositories and CI logs.", tags: ["attack", "credentials"] },
  { source: "nist", code: "SP 800-53 AC-3", title: "Access Enforcement", summary: "Enforce approved authorizations for logical access.", tags: ["nist", "control"] },
  { source: "nist", code: "SP 800-218 PW.7", title: "Review and Analyse Human-Readable Code", summary: "Secure software development framework practice for code review.", tags: ["ssdf"] },
  { source: "cis", code: "CIS Docker 4.1", title: "Run Containers as Non-root", summary: "Create a dedicated user in the image and drop root capabilities.", tags: ["container"] },
  { source: "cis", code: "CIS AWS 2.1.5", title: "Block Public S3 Access", summary: "Enable account-level public access block for all buckets.", tags: ["cloud"] },
  { source: "internal-policy", code: "SEC-12", title: "Secrets Handling Policy", summary: "No secret may be committed to source control; rotation is mandatory after exposure.", tags: ["policy"] },
  { source: "internal-policy", code: "SEC-27", title: "Critical Finding SLA", summary: "Critical findings must reach verified remediation within 7 calendar days.", tags: ["policy", "sla"] },
  { source: "best-practice", code: "BP-INPUT-01", title: "Validate at Trust Boundaries", summary: "Validate structure, then encode for the destination context.", tags: ["input"] },
  { source: "best-practice", code: "BP-AUTHZ-02", title: "Centralise Authorization", summary: "One policy engine, evaluated in the pipeline, audited on every decision.", tags: ["authz"] },
];

export const knowledgeArticles: KnowledgeArticle[] = knowledgeSeeds.map((seed, i) => ({
  id: `kb-${String(i + 1).padStart(3, "0")}`,
  ...seed,
  body: `${seed.summary}\n\nApplied guidance for this platform: implement the control at the request pipeline boundary, cover it with an architectural fitness test, and record the decision in the threat model so future services inherit the same posture. Findings that reference ${seed.code} are automatically linked to this article by the AI triage engine.`,
  url: seed.source === "internal-policy" || seed.source === "best-practice" ? undefined : "https://owasp.org/",
  bookmarked: i % 5 === 0,
  createdAt: iso(int(30, 300)),
  updatedAt: iso(int(1, 30)),
}));

/* ---------------------------------------------------------------- evidence */

export const evidence: AiEvidence[] = investigations.flatMap((inv, i) =>
  [
    {
      kind: "request" as const,
      label: "Reproduction request",
      contentType: "text/http",
      content: `POST /v1/transactions/search HTTP/1.1\nHost: api.acme.io\nAuthorization: Bearer <redacted>\nContent-Type: application/json\n\n{"query":"' OR 1=1 --","accountId":"acct_${1000 + i}"}`,
    },
    {
      kind: "response" as const,
      label: "Server response",
      contentType: "text/http",
      content: `HTTP/1.1 200 OK\nContent-Type: application/json\nX-Request-Id: req-${9000 + i}\n\n{"items":[{"id":"txn_1","amount":1299,"account":"acct_9911"}],"total":${int(2, 4200)}}`,
    },
    {
      kind: "headers" as const,
      label: "Security headers",
      contentType: "application/json",
      content: JSON.stringify({ "content-security-policy": "absent", "strict-transport-security": "max-age=31536000", "x-frame-options": "SAMEORIGIN", "cache-control": "no-store" }, null, 2),
    },
    {
      kind: "payload" as const,
      label: "Decoded token payload",
      contentType: "application/json",
      content: JSON.stringify({ sub: `usr_${400 + i}`, scope: ["transactions.read"], role: "member", alg_header: "none", exp: 1790000000 }, null, 2),
    },
    {
      kind: "log" as const,
      label: "Correlated application log",
      contentType: "text/plain",
      content: `[warn] authz.filter skipped for route /v1/transactions/search\n[info] query executed in ${int(12, 900)}ms rows=${int(1, 4200)}\n[warn] response contained cross-tenant identifiers`,
    },
    {
      kind: "artifact" as const,
      label: "Data-flow graph export",
      contentType: "application/json",
      content: JSON.stringify({ nodes: int(12, 60), edges: int(20, 140), sinks: int(1, 4), sources: int(1, 6) }, null, 2),
    },
  ].map((e, k) => ({
    id: `ev-${i}-${k}`,
    investigationId: inv.id,
    ...e,
    sizeBytes: int(420, 240000),
    capturedAt: iso(int(1, 24), int(0, 22)),
  })),
);

/* ---------------------------------------------------------------- timeline */

const phaseLabels = [
  ["finding", "Finding raised", "Scanner correlation created the finding record."],
  ["validation", "Validation", "Reproduction confirmed against staging."],
  ["investigation", "Investigation opened", "Investigation workspace created and assigned."],
  ["ai-analysis", "AI analysis", "Root cause, attack chain and risk scoring generated."],
  ["recommendation", "Recommendation issued", "Primary and alternative fixes proposed with effort estimate."],
  ["approval", "Approval", "Security review recorded a decision on the plan."],
  ["implementation", "Implementation", "Change merged behind a feature flag."],
  ["verification", "Verification", "Dynamic re-scan and regression pack executed."],
  ["resolved", "Resolved", "Finding closed and evidence archived."],
] as const;

export const timelineEvents: AiTimelineEvent[] = investigations.flatMap((inv, i) => {
  const reached = 3 + (i % 6);
  return phaseLabels.map(([phase, title, detail], p) => ({
    id: `tl-${i}-${p}`,
    investigationId: inv.id,
    phase,
    title,
    detail,
    actor: p === 3 ? "AI Reasoning Engine" : pick(people),
    occurredAt: iso(Math.max(0, 30 - p * 3 - (i % 5))),
    state: p < reached ? ("done" as const) : p === reached ? ("active" as const) : ("pending" as const),
  }));
});

/* ----------------------------------------------------------------- activity */

export const activities: AiActivity[] = Array.from({ length: 24 }, (_, i) => {
  const inv = investigations[i % investigations.length];
  return {
    id: `act-${i}`,
    investigationId: inv.id,
    actor: i % 3 === 0 ? "AI Reasoning Engine" : pick(people),
    action: pick(["generated a root cause analysis for", "raised confidence on", "approved the remediation plan for", "flagged a false positive on", "reconstructed the attack chain for", "produced an executive summary for"]),
    target: inv.key,
    kind: pick(["root-cause", "threat-model", "attack-chain", "recommendation", "risk-scoring", "triage", "false-positive"] as const),
    createdAt: iso(0, i * 3),
  } satisfies AiActivity;
});

/* ---------------------------------------------------------------- reports */

export const reportDefinitions: AiReportDefinition[] = [
  { id: "airep-1", name: "AI Investigation Report", kind: "investigation", audience: "Security engineering", formats: ["pdf", "xlsx", "csv"], schedule: "On demand", sections: ["Summary", "Technical analysis", "Root cause", "Attack chain", "Evidence", "Recommendation"] },
  { id: "airep-2", name: "Executive Risk Report", kind: "executive", audience: "Executive committee", formats: ["pdf"], schedule: "Monthly · 1st", sections: ["Posture", "Top risks", "Business impact", "Roadmap"] },
  { id: "airep-3", name: "Developer Remediation Pack", kind: "developer", audience: "Engineering teams", formats: ["pdf", "csv"], schedule: "Weekly · Monday", sections: ["Tasks", "Implementation notes", "Testing checklist", "Regression checklist"] },
  { id: "airep-4", name: "Portfolio Risk Report", kind: "risk", audience: "Risk & governance", formats: ["pdf", "xlsx"], schedule: "Quarterly", sections: ["Risk matrix", "Dimension scores", "Trend", "Exceptions"] },
  { id: "airep-5", name: "Compliance Evidence Report", kind: "compliance", audience: "Audit", formats: ["pdf", "xlsx", "csv"], schedule: "Quarterly", sections: ["Control coverage", "Findings by standard", "Evidence index"] },
].map((r, i) => ({
  ...r,
  formats: r.formats as AiReportDefinition["formats"],
  lastGeneratedAt: iso(int(1, 20)),
  createdAt: iso(200),
  updatedAt: iso(int(1, 20)),
})) as AiReportDefinition[];

/* ---------------------------------------------------------------- settings */

export const settings: AiSettings = {
  providers: [
    { id: "prov-1", name: "Primary reasoner", vendor: "Azure OpenAI", model: "gpt-5-reasoning", enabled: true, purpose: ["root-cause", "attack-chain", "recommendation"], maxTokens: 32000, temperature: 0.2 },
    { id: "prov-2", name: "Triage classifier", vendor: "Self-hosted", model: "asp-triage-v2", enabled: true, purpose: ["triage", "false-positive"], maxTokens: 8000, temperature: 0.0 },
    { id: "prov-3", name: "Threat modelling assistant", vendor: "Anthropic", model: "claude-sonnet-4.5", enabled: false, purpose: ["threat-model", "risk-scoring"], maxTokens: 64000, temperature: 0.3 },
  ],
  prompts: [
    { id: "pt-1", name: "Root cause reconstruction", kind: "root-cause", version: "v7", updatedAt: iso(6), body: "Given the finding, evidence bundle and repository context, reconstruct the causal chain from finding to recommended strategy. Cite every hop." },
    { id: "pt-2", name: "Attack chain mapping", kind: "attack-chain", version: "v4", updatedAt: iso(14), body: "Map the exploitation path onto MITRE ATT&CK enterprise tactics; rate plausibility per hop and mark detection and blocking coverage." },
    { id: "pt-3", name: "Remediation proposal", kind: "recommendation", version: "v9", updatedAt: iso(3), body: "Propose a primary and an alternative fix with complexity, effort, breaking-change risk and a verification checklist." },
    { id: "pt-4", name: "Executive narrative", kind: "risk-scoring", version: "v3", updatedAt: iso(21), body: "Summarise business exposure for a non-technical audience in under 200 words with a prioritised roadmap." },
  ],
  policies: [
    { id: "pol-1", name: "Auto-analyse critical findings", description: "Every critical or high finding is queued for AI analysis within 5 minutes of detection.", autoAnalyze: true, requireHumanReview: true, appliesTo: ["critical", "high"] },
    { id: "pol-2", name: "Human review before closure", description: "No investigation may reach Resolved without a named security reviewer.", autoAnalyze: false, requireHumanReview: true, appliesTo: ["all"] },
    { id: "pol-3", name: "Dependency findings batching", description: "Dependency findings are grouped per package and analysed as a single investigation.", autoAnalyze: true, requireHumanReview: false, appliesTo: ["dependency"] },
  ],
  thresholds: { minConfidence: 55, autoApproveConfidence: 92, criticalRiskScore: 80, highRiskScore: 60 },
  notificationRules: [
    { id: "nr-1", event: "Critical investigation opened", channels: ["email", "slack"], enabled: true, recipients: ["security-oncall@acme.io"] },
    { id: "nr-2", event: "Recommendation awaiting approval", channels: ["slack"], enabled: true, recipients: ["#appsec-review"] },
    { id: "nr-3", event: "Confidence dropped below threshold", channels: ["email"], enabled: false, recipients: ["appsec-leads@acme.io"] },
    { id: "nr-4", event: "Remediation verification failed", channels: ["slack", "webhook"], enabled: true, recipients: ["#appsec-review"] },
  ],
  defaultReportIds: ["airep-1", "airep-2"],
};

/* --------------------------------------------------------------- analytics */

export const confidenceTrend = dayLabels(30).map((date) => ({
  date,
  confidence: 62 + int(0, 26),
  falsePositiveRate: 4 + int(0, 9),
}));

export const investigationTimelineSeries = dayLabels(30).map((date) => ({
  date,
  opened: int(2, 14),
  resolved: int(1, 12),
}));

export const findingCategoryCounts = Array.from(
  findingCatalog.reduce((map, f) => {
    map.set(f.category, (map.get(f.category) ?? 0) + int(3, 24));
    return map;
  }, new Map<string, number>()),
).map(([category, count]) => ({ category, count }));

export const riskTrendSeries = dayLabels(30).map((date) => ({
  date,
  business: 40 + int(0, 45),
  technical: 35 + int(0, 50),
  operational: 25 + int(0, 40),
  compliance: 20 + int(0, 45),
}));

export const savedViews = [
  { id: "sv-1", name: "My critical queue", entity: "investigations", params: { filters: { priority: "critical" }, sortBy: "updatedAt", sortDir: "desc" as const }, shared: false },
  { id: "sv-2", name: "Awaiting security review", entity: "investigations", params: { filters: { status: "awaiting-review" } }, shared: true },
  { id: "sv-3", name: "Low confidence — verify", entity: "investigations", params: { sortBy: "confidence", sortDir: "asc" as const }, shared: true },
];
