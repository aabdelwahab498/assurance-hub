import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cloud } from "lucide-react";
import {
  DataGrid,
  Drawer,
  FilterBar,
  PropertyPanel,
  SeverityBadge,
  StatusBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { titleCase } from "@/shared/utils/format";
import type { CloudResourceFinding } from "@/services/security/types";
import { cloudProviderSummaryQuery, cloudResourcesQuery } from "../queries";
import { SeverityCounts } from "../components/charts";

const providerOptions = ["aws", "azure", "gcp"].map((v) => ({ label: v.toUpperCase(), value: v }));
const serviceOptions = ["iam", "storage", "secrets", "networking", "identity", "compute"].map((v) => ({
  label: titleCase(v),
  value: v,
}));
const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: titleCase(v), value: v }));
const statusOptions = ["open", "in-progress", "resolved", "ignored", "false-positive"].map((v) => ({
  label: titleCase(v),
  value: v,
}));

export function CloudPage() {
  const [open, setOpen] = useState<CloudResourceFinding | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { provider: "all", service: "all", severity: "all", status: "all" },
    defaultSortBy: "createdAt",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(cloudResourcesQuery(params));
  const summary = useQuery(cloudProviderSummaryQuery());

  const columns = useMemo<DataGridColumn<CloudResourceFinding>[]>(
    () => [
      {
        id: "resource",
        header: "Resource",
        sortKey: "resourceName",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">{row.resourceName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.title}</p>
          </div>
        ),
      },
      {
        id: "provider",
        header: "Provider",
        sortKey: "provider",
        hideBelow: "md",
        cell: (row) => <ToneBadge tone="muted">{row.provider.toUpperCase()}</ToneBadge>,
      },
      { id: "service", header: "Service", sortKey: "service", hideBelow: "lg", cell: (row) => titleCase(row.service) },
      {
        id: "account",
        header: "Account / Region",
        hideBelow: "xl",
        cell: (row) => (
          <div className="text-xs">
            <p className="font-medium">{row.accountLabel}</p>
            <p className="text-muted-foreground">{row.region}</p>
          </div>
        ),
      },
      { id: "benchmark", header: "Benchmark", hideBelow: "xl", cell: (row) => <span className="font-mono text-[11px]">{row.benchmark}</span> },
      { id: "severity", header: "Severity", sortKey: "severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "status", header: "Status", sortKey: "status", cell: (row) => <StatusBadge kind="issue" status={row.status} /> },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Cloud Security"
      description="Cloud posture findings across every connected provider, account and region."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {summary.data?.map((s) => (
          <section key={s.provider} className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="size-4 text-muted-foreground" />
                <p className="text-sm font-semibold">{s.provider.toUpperCase()}</p>
              </div>
              <ToneBadge tone="muted">{s.accounts} accounts</ToneBadge>
            </div>
            <div className="mt-3">
              <SeverityCounts counts={s.findings} />
            </div>
          </section>
        ))}
      </div>

      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No cloud findings match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search resources, accounts, regions…"
        toolbar={
          <FilterBar
            items={[
              { id: "provider", label: "Provider", value: String(filters.filters.provider), options: providerOptions, onChange: (v) => filters.setFilter("provider", v) },
              { id: "service", label: "Service", value: String(filters.filters.service), options: serviceOptions, onChange: (v) => filters.setFilter("service", v) },
              { id: "severity", label: "Severity", value: String(filters.filters.severity), options: severityOptions, onChange: (v) => filters.setFilter("severity", v) },
              { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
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
        onRowClick={setOpen}
      />

      <Drawer
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.resourceName ?? ""}
        description={open ? `${open.provider.toUpperCase()} · ${titleCase(open.service)}` : undefined}
        width={480}
      >
        {open && (
          <PropertyPanel
            rows={[
              { label: "Finding", value: open.title },
              { label: "Severity", value: <SeverityBadge severity={open.severity} /> },
              { label: "Status", value: <StatusBadge kind="issue" status={open.status} /> },
              { label: "Provider", value: open.provider.toUpperCase() },
              { label: "Service", value: titleCase(open.service) },
              { label: "Account", value: open.accountLabel },
              { label: "Region", value: open.region },
              { label: "Benchmark control", value: <span className="font-mono text-xs">{open.benchmark}</span> },
            ]}
          />
        )}
      </Drawer>
    </ManagementLayout>
  );
}
