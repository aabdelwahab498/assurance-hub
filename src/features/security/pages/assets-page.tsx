import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataGrid,
  FilterBar,
  InspectorPanel,
  PropertyPanel,
  RiskBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { relativeTime, titleCase } from "@/shared/utils/format";
import { assetService } from "@/services/security";
import type { SecurityAsset } from "@/services/security/types";
import { assetSummaryQuery, assetsQuery } from "../queries";
import { SeverityBar, SeverityCounts } from "../components/charts";

const typeOptions = [
  "project",
  "repository",
  "domain",
  "subdomain",
  "server",
  "container",
  "cloud-resource",
  "api",
  "application",
  "mobile-app",
].map((v) => ({ label: titleCase(v), value: v }));

const exposureOptions = ["public", "partner", "internal", "private"].map((v) => ({ label: titleCase(v), value: v }));
const riskOptions = ["critical", "high", "moderate", "low"].map((v) => ({ label: titleCase(v), value: v }));

export function AssetInventoryPage() {
  const [active, setActive] = useState<SecurityAsset | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { type: "all", exposure: "all", riskLevel: "all", environment: "all" },
    defaultSortBy: "riskScore",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(assetsQuery(params));
  const summary = useQuery(assetSummaryQuery());

  const columns = useMemo<DataGridColumn<SecurityAsset>[]>(
    () => [
      {
        id: "name",
        header: "Asset",
        sortKey: "name",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{row.identifier}</p>
          </div>
        ),
      },
      { id: "type", header: "Type", sortKey: "type", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{titleCase(row.type)}</ToneBadge> },
      { id: "exposure", header: "Exposure", hideBelow: "lg", cell: (row) => <ToneBadge tone={row.exposure === "public" ? "critical" : row.exposure === "internal" ? "medium" : "muted"}>{titleCase(row.exposure)}</ToneBadge> },
      { id: "risk", header: "Risk", sortKey: "riskScore", cell: (row) => <RiskBadge risk={row.riskLevel} /> },
      {
        id: "findings",
        header: "Findings",
        width: "170px",
        cell: (row) => (
          <div className="space-y-1">
            <SeverityCounts counts={row.findings} />
            <SeverityBar counts={row.findings} />
          </div>
        ),
      },
      { id: "owner", header: "Owner", hideBelow: "xl", cell: (row) => <span className="text-xs text-muted-foreground">{row.owner}</span> },
      {
        id: "scanned",
        header: "Last scan",
        sortKey: "lastScannedAt",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.lastScannedAt ? relativeTime(row.lastScannedAt) : "Never"}</span>,
      },
    ],
    [],
  );

  const onExport = async () => {
    const blob = await assetService.export(params, "csv");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "security-assets.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ManagementLayout
      title="Asset Inventory"
      description="Every application, API, repository, host, container and cloud resource under continuous assessment."
      actions={
        <Button variant="outline" size="sm" onClick={onExport}>
          <Download className="size-3.5" /> Export inventory
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {summary.data?.slice(0, 6).map((s) => (
          <div key={s.type} className="panel p-3">
            <p className="truncate text-[11px] text-muted-foreground">{titleCase(String(s.type))}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{s.count}</p>
            <p className="text-[11px] text-critical">{s.atRisk} at risk</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DataGrid
          columns={columns}
          rows={query.data?.items}
          rowKey={(row) => row.id}
          isLoading={query.isLoading}
          isError={query.isError}
          onRetry={() => query.refetch()}
          emptyTitle="No assets match the current filters"
          search={search.term}
          onSearchChange={search.setTerm}
          searchPlaceholder="Search assets, owners, technologies…"
          toolbar={
            <FilterBar
              items={[
                { id: "type", label: "Type", value: String(filters.filters.type), options: typeOptions, onChange: (v) => filters.setFilter("type", v) },
                { id: "exposure", label: "Exposure", value: String(filters.filters.exposure), options: exposureOptions, onChange: (v) => filters.setFilter("exposure", v) },
                { id: "riskLevel", label: "Risk", value: String(filters.filters.riskLevel), options: riskOptions, onChange: (v) => filters.setFilter("riskLevel", v) },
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
        />

        <div className="hidden min-h-[420px] xl:block">
          {active ? (
            <InspectorPanel
              title={active.name}
              subtitle={active.identifier}
              onClose={() => setActive(null)}
              className="rounded-lg border"
            >
              <div className="space-y-4">
                <PropertyPanel
                  columns={2}
                  rows={[
                    { label: "Type", value: titleCase(active.type) },
                    { label: "Environment", value: titleCase(active.environment) },
                    { label: "Exposure", value: titleCase(active.exposure) },
                    { label: "Risk score", value: `${active.riskScore}/100` },
                    { label: "Owner", value: active.owner },
                    { label: "Team", value: active.team },
                    { label: "Project", value: active.projectName },
                    { label: "Status", value: titleCase(active.status) },
                  ]}
                />
                <div>
                  <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Findings
                  </p>
                  <SeverityCounts counts={active.findings} />
                  <SeverityBar counts={active.findings} className="mt-2" />
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Technologies
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {active.technologies.map((t) => (
                      <ToneBadge key={t} tone="muted">
                        {t}
                      </ToneBadge>
                    ))}
                  </div>
                </div>
              </div>
            </InspectorPanel>
          ) : (
            <div className="panel grid h-full place-items-center p-6 text-center text-xs text-muted-foreground">
              Select an asset to inspect its risk profile.
            </div>
          )}
        </div>
      </div>
    </ManagementLayout>
  );
}
