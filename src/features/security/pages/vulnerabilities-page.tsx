import { useQuery } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { PageState } from "@/shared/components";
import { vulnerabilityFacetsQuery } from "../queries";
import { FindingsTable } from "../components/findings-table";
import { severityColor } from "../components/charts";

export function VulnerabilitiesPage() {
  const facets = useQuery(vulnerabilityFacetsQuery());

  return (
    <ManagementLayout
      title="Vulnerability Explorer"
      description="Unified, filterable register of every finding across all security domains, projects and environments."
    >
      <PageState
        isLoading={facets.isLoading}
        isError={facets.isError}
        error={facets.error}
        onRetry={() => facets.refetch()}
        skeleton="spinner"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {facets.data?.severities.map((s) => (
            <div key={s.value} className="panel flex items-center gap-3 p-3">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: severityColor[s.value] }} />
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{s.value}</p>
                <p className="text-xl font-semibold tabular-nums">{s.count}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {facets.data?.statuses.map((s) => (
            <div key={s.value} className="panel p-3">
              <p className="text-[11px] capitalize text-muted-foreground">{s.value.replace("-", " ")}</p>
              <p className="text-lg font-semibold tabular-nums">{s.count}</p>
            </div>
          ))}
        </div>
      </PageState>

      <FindingsTable title="Vulnerabilities" pageSize={12} />
    </ManagementLayout>
  );
}
