import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, ScanSearch, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  DataGrid,
  Drawer,
  FilterBar,
  LogViewer,
  PropertyPanel,
  StatusBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatBytes, formatDuration, formatNumber, relativeTime, titleCase } from "@/shared/utils/format";
import type { SecurityScan } from "@/services/security/types";
import { scanLogsQuery, scanProfilesQuery, scanQueueQuery, scansQuery } from "../queries";
import { SeverityBar, SeverityCounts } from "../components/charts";

const statusOptions = ["queued", "running", "completed", "failed"].map((v) => ({ label: titleCase(v), value: v }));
const profileOptions = ["quick", "full", "scheduled", "custom"].map((v) => ({ label: titleCase(v), value: v }));

export function ScansPage() {
  const [openScan, setOpenScan] = useState<SecurityScan | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { status: "all", profile: "all" },
    defaultSortBy: "createdAt",
    defaultSortDir: "desc",
    pageSize: 10,
  });

  const query = useQuery(scansQuery(params));
  const queue = useQuery(scanQueueQuery());
  const profiles = useQuery(scanProfilesQuery());
  const logs = useQuery({ ...scanLogsQuery(openScan?.id ?? ""), enabled: Boolean(openScan) });

  const columns = useMemo<DataGridColumn<SecurityScan>[]>(
    () => [
      {
        id: "name",
        header: "Scan",
        sortKey: "name",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.targets.length} targets · {row.engines.join(", ")}
            </p>
          </div>
        ),
      },
      { id: "profile", header: "Profile", sortKey: "profile", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{titleCase(row.profile)}</ToneBadge> },
      {
        id: "status",
        header: "Status",
        sortKey: "status",
        width: "170px",
        cell: (row) => (
          <div className="space-y-1">
            <StatusBadge kind="execution" status={row.status} />
            {row.status === "running" && <Progress value={row.progress} className="h-1" />}
            <p className="text-[11px] text-muted-foreground">{row.currentPhase}</p>
          </div>
        ),
      },
      {
        id: "findings",
        header: "Findings",
        width: "160px",
        hideBelow: "lg",
        cell: (row) => (
          <div className="space-y-1">
            <SeverityCounts counts={row.findings} />
            <SeverityBar counts={row.findings} />
          </div>
        ),
      },
      {
        id: "requests",
        header: "Requests",
        align: "right",
        hideBelow: "xl",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{formatNumber(row.requestsSent)}</span>,
      },
      {
        id: "duration",
        header: "Duration",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="font-mono text-xs">{row.durationMs ? formatDuration(row.durationMs) : "—"}</span>,
      },
      {
        id: "when",
        header: "Started",
        sortKey: "createdAt",
        align: "right",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.startedAt ? relativeTime(row.startedAt) : "Not started"}</span>,
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Security Scans"
      description="Configure, launch and monitor assessment runs across every security engine."
      actions={
        <Button size="sm">
          <ScanSearch className="size-3.5" /> New scan
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {(queue.data?.length ?? 0) > 0 && (
            <section className="panel p-4">
              <h2 className="mb-3 text-sm font-semibold">Live queue</h2>
              <ul className="space-y-3">
                {queue.data?.map((s) => (
                  <li key={s.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="truncate font-medium">{s.name}</span>
                      <StatusBadge kind="execution" status={s.status} />
                    </div>
                    <Progress value={s.progress} className="h-1.5" />
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{s.currentPhase}</span>
                      <span className="tabular-nums">{s.progress}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <DataGrid
            columns={columns}
            rows={query.data?.items}
            rowKey={(row) => row.id}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => query.refetch()}
            emptyTitle="No scans match the current filters"
            search={search.term}
            onSearchChange={search.setTerm}
            searchPlaceholder="Search scans…"
            toolbar={
              <FilterBar
                items={[
                  { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
                  { id: "profile", label: "Profile", value: String(filters.filters.profile), options: profileOptions, onChange: (v) => filters.setFilter("profile", v) },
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
            onRowClick={setOpenScan}
          />
        </div>

        <aside className="space-y-4">
          <section className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">Scan profiles</h2>
            <ul className="space-y-3">
              {profiles.data?.map((p) => (
                <li key={p.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium">{p.name}</p>
                    <ToneBadge tone={p.enabled ? "success" : "muted"}>{p.enabled ? "Enabled" : "Disabled"}</ToneBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{p.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.domains.slice(0, 4).map((d) => (
                      <ToneBadge key={d} tone="muted">
                        {d}
                      </ToneBadge>
                    ))}
                    {p.domains.length > 4 && <ToneBadge tone="muted">+{p.domains.length - 4}</ToneBadge>}
                  </div>
                  <Button variant="outline" size="sm" className="mt-2 h-7 w-full text-xs">
                    <Play className="size-3" /> Run profile
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <Drawer
        open={Boolean(openScan)}
        onOpenChange={(open) => !open && setOpenScan(null)}
        title={openScan?.name ?? ""}
        description={openScan ? `${titleCase(openScan.profile)} profile · ${openScan.engines.join(", ")}` : undefined}
        width={720}
      >
        {openScan && (
          <Tabs defaultValue="console">
            <TabsList>
              <TabsTrigger value="console">Console</TabsTrigger>
              <TabsTrigger value="targets">Targets</TabsTrigger>
              <TabsTrigger value="artifacts">Artifacts</TabsTrigger>
            </TabsList>

            <TabsContent value="console" className="space-y-3">
              <PropertyPanel
                columns={2}
                rows={[
                  { label: "Status", value: <StatusBadge kind="execution" status={openScan.status} /> },
                  { label: "Progress", value: `${openScan.progress}%` },
                  { label: "Phase", value: openScan.currentPhase },
                  { label: "Requests", value: formatNumber(openScan.requestsSent) },
                  { label: "Duration", value: openScan.durationMs ? formatDuration(openScan.durationMs) : "—" },
                  { label: "Triggered by", value: openScan.triggeredBy },
                ]}
              />
              <LogViewer
                logs={(logs.data ?? []).map((l, i) => ({
                  id: `${openScan.id}-${i}`,
                  timestamp: l.ts,
                  level: l.level,
                  source: l.source,
                  message: l.message,
                }))}
                height={360}
              />
            </TabsContent>

            <TabsContent value="targets">
              <ul className="divide-y divide-border">
                {openScan.targets.map((t) => (
                  <li key={t.assetId} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium">{t.assetName}</span>
                    <ToneBadge tone="muted">{titleCase(t.type)}</ToneBadge>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="artifacts">
              <ul className="divide-y divide-border">
                {openScan.artifacts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-mono">{a.name}</span>
                    <span className="text-muted-foreground">{formatBytes(a.sizeBytes)}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          </Tabs>
        )}
        {openScan?.status === "running" && (
          <Button variant="outline" size="sm" className="mt-4 w-full text-critical">
            <Square className="size-3.5" /> Cancel scan
          </Button>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
