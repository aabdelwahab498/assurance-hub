/**
 * HTTP adapter for Remediation Verification backed by ASP.NET Core /api/v1/findings & /api/v1/security/scans/reverify.
 */
import { httpFetch } from "../http";
import type { ID } from "@/shared/types";
import type {
  RemediationVerificationService,
  VerificationOutcome,
  VerificationRun,
} from "./types";

interface ApiVerificationRecordDto {
  id: string;
  findingId: string;
  baselineScanId?: string | null;
  reverifyScanId: string;
  outcome: string;
  beforeSummary: string;
  afterSummary: string;
  triggeredBy: string;
  verifiedAt: string;
}

function mapRun(dto: ApiVerificationRecordDto): VerificationRun {
  const outcome = (dto.outcome as VerificationOutcome) || "needs-review";
  return {
    id: dto.id,
    findingId: dto.findingId,
    outcome,
    startedAt: dto.verifiedAt,
    finishedAt: dto.verifiedAt,
    triggeredBy: dto.triggeredBy,
    steps: [
      {
        id: `${dto.id}-s1`,
        label: "VulnRevealer targeted post-fix re-scan",
        status: outcome === "passed" ? "passed" : outcome === "failed" ? "failed" : "running",
        detail: dto.afterSummary,
        at: dto.verifiedAt,
      },
    ],
    before: [{ label: "Before", value: dto.beforeSummary }],
    after: [{ label: "After", value: dto.afterSummary }],
  };
}

export const httpRemediationVerificationService: RemediationVerificationService = {
  history: async (findingId: ID) => {
    const items = await httpFetch<ApiVerificationRecordDto[]>(`/findings/${findingId}/verifications`);
    return items.map(mapRun);
  },
  rerun: async (findingId: ID) => {
    const scan = await httpFetch<{ id: string; createdAt: string }>("/security/scans/reverify", {
      method: "POST",
      body: JSON.stringify({
        findingId,
        targetIdentifier: "./",
        targetType: "repository",
        reportLanguage: "ar",
        authorization: {
          authorizedBy: "operator",
          scopeStatement: "Authorized post-fix re-verification from Assurance Hub Remediation Verification",
          allowedHosts: [],
          allowedPaths: ["./"],
          confirmedAt: new Date().toISOString(),
        },
      }),
    });
    return {
      id: scan.id,
      findingId,
      outcome: "running",
      startedAt: scan.createdAt,
      triggeredBy: "VulnRevealer",
      steps: [
        {
          id: `${scan.id}-queued`,
          label: "Queued VulnRevealer post-fix re-scan",
          status: "running",
          detail: "Dispatched to isolated worker queue (scan.reverify).",
          at: scan.createdAt,
        },
      ],
      before: [{ label: "Baseline", value: "Previous finding open" }],
      after: [{ label: "Re-scan", value: "Pending isolated worker result" }],
    };
  },
  setOutcome: async (runId: ID, outcome: VerificationOutcome) => ({
    id: runId,
    findingId: runId,
    outcome,
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    triggeredBy: "operator",
    steps: [],
    before: [],
    after: [],
  }),
};
