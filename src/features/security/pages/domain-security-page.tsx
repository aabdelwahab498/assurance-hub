import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { PageState, ToneBadge } from "@/shared/components";
import { titleCase } from "@/shared/utils/format";
import type { SecurityDomain } from "@/services/security/types";
import { domainChecksQuery, domainCoverageQuery } from "../queries";
import { CoverageRadarChart, severityColor } from "../components/charts";
import { DomainFindingsGrid } from "./domain-findings-grid";

/** Generic findings-style workspace shared by every domain security surface. */
export function DomainSecurityPage({
  domain,
  title,
  description,
  extra,
}: {
  domain: SecurityDomain;
  title: string;
  description: string;
  extra?: ReactNode;
}) {
  const checks = useQuery(domainChecksQuery(domain));
  const coverage = useQuery(domainCoverageQuery(domain));

  const totalFindings = checks.data?.reduce((a, c) => a + c.findings, 0) ?? 0;
  const avgCoverage = checks.data?.length
    ? Math.round(checks.data.reduce((a, c) => a + c.coverage, 0) / checks.data.length)
    : 0;
  const enabledChecks = checks.data?.filter((c) => c.enabled).length ?? 0;

  return (
    <ManagementLayout title={title} description={description}>
      <PageState
        isLoading={checks.isLoading}
        isError={checks.isError}
        error={checks.error}
        onRetry={() => checks.refetch()}
        isEmpty={(checks.data?.length ?? 0) === 0}
        emptyTitle="No checks configured for this domain"
        emptyDescription="Enable checks for this domain to start tracking coverage and findings."
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="panel p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Active checks</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {enabledChecks}/{checks.data?.length ?? 0}
            </p>
          </div>
          <div className="panel p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Open findings</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{totalFindings}</p>
          </div>
          <div className="panel p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Average coverage</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{avgCoverage}%</p>
          </div>
          <div className="panel p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Checks by category</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {[...new Set((checks.data ?? []).map((c) => c.category))].slice(0, 3).map((c) => (
                <ToneBadge key={c} tone="muted">
                  {c}
                </ToneBadge>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            {extra}
            <DomainFindingsGrid domain={domain} title={`${title} findings`} />
          </div>
          <div className="panel p-4">
            <h2 className="mb-2 text-sm font-semibold">Check coverage</h2>
            {coverage.data && coverage.data.length > 0 ? (
              <CoverageRadarChart data={coverage.data} />
            ) : (
              <p className="text-xs text-muted-foreground">No coverage data yet.</p>
            )}
            <div className="mt-3 space-y-1.5">
              {checks.data?.slice(0, 6).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-muted-foreground">{c.code} · {c.name}</span>
                  <span className="font-mono tabular-nums" style={{ color: severityColor[c.severity] }}>
                    {c.findings}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </PageState>
    </ManagementLayout>
  );
}

export { titleCase };
