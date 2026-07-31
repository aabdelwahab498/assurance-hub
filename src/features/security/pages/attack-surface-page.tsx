import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Radar as RadarIcon } from "lucide-react";
import {
  DataGrid,
  FilterBar,
  RiskBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatDate, relativeTime, titleCase } from "@/shared/utils/format";
import type { SurfaceEntry } from "@/services/security/types";
import { surfaceQuery, surfaceSummaryQuery, surfaceTimelineQuery } from "../queries";
import { CategoryBarChart, ChartPanel } from "../components/charts";

const kindOptions = ["domain", "subdomain", "port", "service", "certificate", "dns", "technology"].map((v) => ({
  label: titleCase(v),
  value: v,
}));
const exposureOptions = ["public", "partner", "internal", "private"].map((v) => ({ label: titleCase(v), value: v }));

export function AttackSurfacePage() {
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { kind: "all", exposure: "all", status: "all" },
    defaultSortBy: "discoveredAt",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(surfaceQuery(params));
  const summary = useQuery(surfaceSummaryQuery());
  const timeline = useQuery(surfaceTimelineQuery());

  const columns = useMemo<DataGridColumn<SurfaceEntry>[]>(
    () => [
      {
        id: "value",
        header: "Surface entry",
        sortKey: "value",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-mono text-[13px] font-medium text-foreground">{row.value}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.detail}</p>
          </div>
        ),
      },
      { id: "kind", header: "Kind", sortKey: "kind", cell: (row) => <ToneBadge tone="muted">{titleCase(row.kind)}</ToneBadge> },
      { id: "asset", header: "Asset", hideBelow: "lg", cell: (row) => <span className="text-xs text-muted-foreground">{row.assetName}</span> },
      {
        id: "exposure",
        header: "Exposure",
        hideBelow: "md",
        cell: (row) => (
          <ToneBadge tone={row.exposure === "public" ? "critical" : row.exposure === "internal" ? "medium" : "muted"}>
            {titleCase(row.exposure)}
          </ToneBadge>
        ),
      },
      { id: "risk", header: "Risk", cell: (row) => <RiskBadge risk={row.riskLevel} /> },
      { id: "source", header: "Source", hideBelow: "xl", cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.source}</span> },
      {
        id: "discovered",
        header: "Discovered",
        sortKey: "discoveredAt",
        align: "right",
        hideBelow: "lg",
        cell: (row) => (
          <div className="text-right">
            <p className="text-xs text-muted-foreground">{relativeTime(row.discoveredAt)}</p>
            {row.expiresAt && <p className="text-[11px] text-medium">Expires {formatDate(row.expiresAt)}</p>}
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Attack Surface"
      description="Continuously discovered external footprint: domains, ports, services, certificates, DNS records and technologies."
    >
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-7">
        {summary.data?.map((s) => (
          <div key={String(s.kind)} className="panel p-3">
            <p className="truncate text-[11px] text-muted-foreground">{titleCase(String(s.kind))}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{s.count}</p>
            <p className="text-[11px] text-critical">{s.exposedCount} public</p>
          </div>
        ))}
      </div>

      <ChartPanel
        title="Discovery timeline"
        subtitle="New and retired surface entries over the last 30 days"
        height={200}
        actions={<RadarIcon className="size-4 text-muted-foreground" />}
      >
        <CategoryBarChart
          data={(timeline.data ?? []).map((t) => ({ label: t.date.slice(5), count: t.discovered }))}
          layout="horizontal"
        />
      </ChartPanel>

      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No surface entries match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search hosts, ports, technologies…"
        toolbar={
          <FilterBar
            items={[
              { id: "kind", label: "Kind", value: String(filters.filters.kind), options: kindOptions, onChange: (v) => filters.setFilter("kind", v) },
              { id: "exposure", label: "Exposure", value: String(filters.filters.exposure), options: exposureOptions, onChange: (v) => filters.setFilter("exposure", v) },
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
      />
    </ManagementLayout>
  );
}
