import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layers } from "lucide-react";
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
import { WorkspaceLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { titleCase } from "@/shared/utils/format";
import type { ContainerFinding } from "@/services/security/types";
import { containerImagesQuery, containerSummaryQuery } from "../queries";

const surfaceOptions = ["docker", "image", "compose", "kubernetes", "helm", "registry"].map((v) => ({
  label: titleCase(v),
  value: v,
}));
const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: titleCase(v), value: v }));
const statusOptions = ["open", "in-progress", "resolved", "ignored", "false-positive"].map((v) => ({
  label: titleCase(v),
  value: v,
}));

export function ContainersPage() {
  const [open, setOpen] = useState<ContainerFinding | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { surface: "all", severity: "all", status: "all" },
    defaultSortBy: "createdAt",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(containerImagesQuery(params));
  const summary = useQuery(containerSummaryQuery());

  const layerBreakdown = useMemo(() => {
    if (!open) return [];
    return (query.data?.items ?? [])
      .filter((f) => f.imageName === open.imageName && f.imageTag === open.imageTag)
      .reduce<Record<string, ContainerFinding[]>>((acc, f) => {
        (acc[f.layer] ??= []).push(f);
        return acc;
      }, {});
  }, [open, query.data]);

  const columns = useMemo<DataGridColumn<ContainerFinding>[]>(
    () => [
      {
        id: "image",
        header: "Image",
        sortKey: "imageName",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">
              {row.imageName}:{row.imageTag}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{row.title}</p>
          </div>
        ),
      },
      { id: "registry", header: "Registry", hideBelow: "md", cell: (row) => <span className="text-xs">{row.registry}</span> },
      { id: "surface", header: "Surface", sortKey: "surface", hideBelow: "lg", cell: (row) => <ToneBadge tone="muted">{titleCase(row.surface)}</ToneBadge> },
      { id: "base", header: "Base image", hideBelow: "xl", cell: (row) => <span className="font-mono text-[11px]">{row.baseImage}</span> },
      { id: "layer", header: "Layer", hideBelow: "xl", cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.layer}</span> },
      { id: "severity", header: "Severity", sortKey: "severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "status", header: "Status", sortKey: "status", cell: (row) => <StatusBadge kind="issue" status={row.status} /> },
    ],
    [],
  );

  return (
    <WorkspaceLayout
      title="Container Security"
      description="Image, registry and orchestration vulnerabilities with per-layer breakdown."
      sidebar={
        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold">Surfaces</h2>
          <ul className="space-y-2">
            {summary.data?.map((s) => (
              <li key={s.surface} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium">
                  <Layers className="size-3.5 text-muted-foreground" />
                  {titleCase(s.surface)}
                </span>
                <span className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                  {s.count}
                  {s.critical > 0 && <ToneBadge tone="critical">{s.critical} crit</ToneBadge>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      }
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No container findings match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search images, registries, base images…"
        toolbar={
          <FilterBar
            items={[
              { id: "surface", label: "Surface", value: String(filters.filters.surface), options: surfaceOptions, onChange: (v) => filters.setFilter("surface", v) },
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
        title={open ? `${open.imageName}:${open.imageTag}` : ""}
        description={open ? `${open.registry} · digest ${open.digest.slice(0, 16)}…` : undefined}
        width={520}
      >
        {open && (
          <div className="space-y-4">
            <PropertyPanel
              rows={[
                { label: "Base image", value: <span className="font-mono text-xs">{open.baseImage}</span> },
                { label: "Registry", value: open.registry },
                { label: "Digest", value: <span className="break-all font-mono text-[11px]">{open.digest}</span> },
              ]}
            />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Layer breakdown</h3>
              <ul className="space-y-2">
                {Object.entries(layerBreakdown).map(([layer, findings]) => (
                  <li key={layer} className="rounded-md border border-border p-3">
                    <p className="mb-1.5 font-mono text-[11px] text-muted-foreground">{layer}</p>
                    <ul className="space-y-1.5">
                      {findings.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="min-w-0 flex-1 truncate">{f.title}</span>
                          <SeverityBadge severity={f.severity} />
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </WorkspaceLayout>
  );
}
