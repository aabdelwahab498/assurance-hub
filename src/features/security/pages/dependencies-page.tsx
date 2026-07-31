import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowUpCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataGrid,
  FilterBar,
  InspectorPanel,
  PropertyPanel,
  RiskBadge,
  SeverityBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { titleCase } from "@/shared/utils/format";
import { dependencyService } from "@/services/security";
import type { DependencyPackage } from "@/services/security/types";
import { dependencyPackagesQuery, domainCoverageQuery, licenseSummaryQuery } from "../queries";
import { CoverageRadarChart, severityColor } from "../components/charts";

const ecosystemOptions = ["npm", "nuget", "pypi", "maven", "go", "cargo"].map((v) => ({ label: v, value: v }));
const licenseRiskOptions = ["critical", "high", "moderate", "low"].map((v) => ({ label: titleCase(v), value: v }));

export function DependenciesPage() {
  const queryClient = useQueryClient();
  const [active, setActive] = useState<DependencyPackage | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { ecosystem: "all", licenseRisk: "all", projectName: "all" },
    defaultSortBy: "name",
    defaultSortDir: "asc",
    pageSize: 12,
  });

  const query = useQuery(dependencyPackagesQuery(params));
  const licenses = useQuery(licenseSummaryQuery());
  const coverage = useQuery(domainCoverageQuery("dependency"));

  const outdatedCount = query.data?.items.filter((p) => p.outdated).length ?? 0;
  const vulnerableCount = query.data?.items.filter((p) => p.cves.length > 0).length ?? 0;
  const criticalCveCount = query.data?.items.reduce((a, p) => a + p.cves.filter((c) => c.severity === "critical").length, 0) ?? 0;

  // TODO(api): replace with POST /api/security/dependencies/packages/upgrade once the
  // ASP.NET Core endpoint exists — optimistic update against the packages cache today.
  const upgradeSelected = async () => {
    queryClient.setQueryData(dependencyPackagesQuery(params).queryKey, (old: unknown) => {
      const data = old as { items: DependencyPackage[]; total: number; page: number; pageSize: number } | undefined;
      if (!data) return data;
      return {
        ...data,
        items: data.items.map((p) =>
          selected.includes(p.id) ? { ...p, currentVersion: p.latestVersion, outdated: false, cves: [] } : p,
        ),
      };
    });
    toast.success(`Upgrade requested for ${selected.length} package${selected.length === 1 ? "" : "s"}`);
    setSelected([]);
  };

  const onExport = async () => {
    const rows = (query.data?.items ?? []).map((p) => ({
      name: p.name,
      ecosystem: p.ecosystem,
      current: p.currentVersion,
      latest: p.latestVersion,
      license: p.license,
      cves: p.cves.length,
    }));
    const blob = new Blob([[Object.keys(rows[0] ?? {}).join(","), ...rows.map((r) => Object.values(r).join(","))].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dependencies.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Dependencies exported as CSV");
  };

  const columns = useMemo<DataGridColumn<DependencyPackage>[]>(
    () => [
      {
        id: "name",
        header: "Package",
        sortKey: "name",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.projectName} · {row.direct ? "direct" : "transitive"}
            </p>
          </div>
        ),
      },
      { id: "ecosystem", header: "Ecosystem", sortKey: "ecosystem", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{row.ecosystem}</ToneBadge> },
      {
        id: "version",
        header: "Version",
        hideBelow: "lg",
        cell: (row) => (
          <div className="font-mono text-[11px]">
            <span className={row.outdated ? "text-medium" : "text-foreground"}>{row.currentVersion}</span>
            {row.outdated && <span className="text-muted-foreground"> → {row.latestVersion}</span>}
          </div>
        ),
      },
      { id: "license", header: "License", sortKey: "license", hideBelow: "xl", cell: (row) => <RiskBadge risk={row.licenseRisk} /> },
      {
        id: "cves",
        header: "CVEs",
        align: "right",
        cell: (row) =>
          row.cves.length ? (
            <div className="flex flex-wrap justify-end gap-1">
              {row.cves.slice(0, 2).map((c) => (
                <SeverityBadge key={c.id} severity={c.severity} />
              ))}
              {row.cves.length > 2 && <span className="text-[11px] text-muted-foreground">+{row.cves.length - 2}</span>}
            </div>
          ) : (
            <span className="text-[11px] text-success">Clean</span>
          ),
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Dependency Risk"
      description="Software composition analysis across npm, NuGet, PyPI, Maven, Go and Cargo dependency trees."
      actions={
        <Button variant="outline" size="sm" onClick={onExport} aria-label="Export dependencies as CSV">
          <Download className="size-3.5" /> Export
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Tracked packages</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{query.data?.total ?? 0}</p>
        </div>
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Outdated (page)</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{outdatedCount}</p>
        </div>
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Vulnerable (page)</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-critical">{vulnerableCount}</p>
        </div>
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Critical CVEs (page)</p>
          <p className="mt-1 text-xl font-semibold tabular-nums" style={{ color: severityColor.critical }}>
            {criticalCveCount}
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <DataGrid
          columns={columns}
          rows={query.data?.items}
          rowKey={(row) => row.id}
          isLoading={query.isLoading}
          isError={query.isError}
          onRetry={() => query.refetch()}
          emptyTitle="No dependencies match the current filters"
          search={search.term}
          onSearchChange={search.setTerm}
          searchPlaceholder="Search packages, licenses, projects…"
          toolbar={
            <FilterBar
              items={[
                { id: "ecosystem", label: "Ecosystem", value: String(filters.filters.ecosystem), options: ecosystemOptions, onChange: (v) => filters.setFilter("ecosystem", v) },
                { id: "licenseRisk", label: "License risk", value: String(filters.filters.licenseRisk), options: licenseRiskOptions, onChange: (v) => filters.setFilter("licenseRisk", v) },
              ]}
              onReset={filters.reset}
            />
          }
          sortBy={sorting.sortBy}
          sortDir={sorting.sortDir}
          onSortChange={sorting.toggle}
          page={pagination.page}
          pageSize={pagination.pageSize}
          total={query.data?.total ?? 0}
          onPageChange={pagination.setPage}
          onRowClick={setActive}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          bulkActions={(ids) => (
            <>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={upgradeSelected} aria-label="Upgrade selected packages">
                <ArrowUpCircle className="size-3.5" /> Upgrade
              </Button>
              <span className="text-[11px] text-muted-foreground">{ids.length} selected</span>
            </>
          )}
        />

        <div className="space-y-4">
          <div className="hidden min-h-[240px] xl:block">
            {active ? (
              <InspectorPanel title={active.name} subtitle={`${active.projectName} · ${active.ecosystem}`} onClose={() => setActive(null)} className="rounded-lg border">
                <div className="space-y-4">
                  <PropertyPanel
                    columns={2}
                    rows={[
                      { label: "Current version", value: active.currentVersion },
                      { label: "Latest version", value: active.latestVersion },
                      { label: "License", value: active.license },
                      { label: "License risk", value: <RiskBadge risk={active.licenseRisk} /> },
                      { label: "Type", value: active.direct ? "Direct" : "Transitive" },
                      { label: "Outdated", value: active.outdated ? "Yes" : "No" },
                    ]}
                  />
                  <div>
                    <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      Known CVEs
                    </p>
                    {active.cves.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No known vulnerabilities.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {active.cves.map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 rounded-md border border-border p-2 text-xs">
                            <span className="font-mono">{c.id}</span>
                            <div className="flex items-center gap-2">
                              <SeverityBadge severity={c.severity} />
                              <span className="font-mono text-muted-foreground">CVSS {c.cvss.toFixed(1)}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </InspectorPanel>
            ) : (
              <div className="panel grid h-full place-items-center p-6 text-center text-xs text-muted-foreground">
                Select a package to inspect its CVEs and license posture.
              </div>
            )}
          </div>

          <div className="panel p-4">
            <h2 className="mb-2 text-sm font-semibold">License distribution</h2>
            <div className="space-y-1.5">
              {licenses.data?.slice(0, 8).map((l) => (
                <div key={l.license} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-muted-foreground">{l.license}</span>
                  <div className="flex items-center gap-2">
                    <RiskBadge risk={l.risk} />
                    <span className="font-mono tabular-nums">{l.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {coverage.data && coverage.data.length > 0 && (
            <div className="panel p-4">
              <h2 className="mb-2 text-sm font-semibold">Scan coverage</h2>
              <CoverageRadarChart data={coverage.data} />
            </div>
          )}
        </div>
      </div>
    </ManagementLayout>
  );
}
