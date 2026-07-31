import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, CheckCircle2, KeyRound, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionButton, DataGrid, FilterBar, InspectorPanel, PropertyPanel, SeverityBadge, StatusBadge, ToneBadge, type DataGridColumn } from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { Permission } from "@/shared/enums";
import { useQueryParams } from "@/shared/hooks";
import { relativeTime, titleCase } from "@/shared/utils/format";
import type { SecretFinding } from "@/services/security/types";
import { secretsQuery } from "../queries";

const kindOptions = ["api-key", "jwt-secret", "private-key", "password", "token", "certificate", "env-var"].map((v) => ({
  label: titleCase(v),
  value: v,
}));
const severityOptions = ["critical", "high", "medium", "low"].map((v) => ({ label: v, value: v }));
const statusOptions = ["open", "triaged", "in-progress", "resolved", "ignored"].map((v) => ({ label: v, value: v }));

export function SecretsPage() {
  const queryClient = useQueryClient();
  const [active, setActive] = useState<SecretFinding | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { kind: "all", severity: "all", status: "all" },
    defaultSortBy: "entropy",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(secretsQuery(params));
  const openCount = query.data?.items.filter((s) => s.status === "open").length ?? 0;
  const verifiedCount = query.data?.items.filter((s) => s.verified).length ?? 0;
  const criticalCount = query.data?.items.filter((s) => s.severity === "critical").length ?? 0;

  // TODO(api): replace with POST /api/security/secrets/{id}/{revoke|rotate|false-positive}
  // once the ASP.NET Core endpoints exist — optimistic update against the secrets cache today.
  const applyAction = async (action: "revoke" | "rotate" | "false-positive", label: string) => {
    const status: SecretFinding["status"] = action === "false-positive" ? "ignored" : "resolved";
    queryClient.setQueryData(secretsQuery(params).queryKey, (old: unknown) => {
      const data = old as { items: SecretFinding[]; total: number; page: number; pageSize: number } | undefined;
      if (!data) return data;
      return { ...data, items: data.items.map((s) => (selected.includes(s.id) ? { ...s, status } : s)) };
    });
    toast.success(`${selected.length} secret${selected.length === 1 ? "" : "s"} ${label}`);
    setSelected([]);
  };

  const columns = useMemo<DataGridColumn<SecretFinding>[]>(
    () => [
      {
        id: "detector",
        header: "Secret",
        sortKey: "detector",
        cell: (row) => (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ToneBadge tone="muted">{titleCase(row.kind)}</ToneBadge>
              <SeverityBadge severity={row.severity} />
              {row.verified && <ToneBadge tone="critical">Verified</ToneBadge>}
            </div>
            <p className="mt-0.5 truncate text-[13px] font-medium text-foreground">{row.detector}</p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{row.filePath}:{row.line}</p>
          </div>
        ),
      },
      { id: "masked", header: "Masked value", hideBelow: "lg", cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.maskedValue}</span> },
      { id: "repo", header: "Repository", hideBelow: "md", cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-xs text-foreground">{row.repository}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">{row.commitSha.slice(0, 8)}</p>
        </div>
      ) },
      { id: "status", header: "Status", sortKey: "status", cell: (row) => <StatusBadge kind="issue" status={row.status} /> },
      { id: "author", header: "Author", hideBelow: "xl", cell: (row) => <span className="text-xs text-muted-foreground">{row.author}</span> },
      { id: "seen", header: "Found", sortKey: "updatedAt", align: "right", hideBelow: "lg", cell: (row) => <span className="text-xs text-muted-foreground">{relativeTime(row.updatedAt)}</span> },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Leaked Secrets"
      description="API keys, tokens, credentials and certificates detected across source, commit history and configuration files."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total detections</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{query.data?.total ?? 0}</p>
        </div>
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Open (page)</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{openCount}</p>
        </div>
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Verified live (page)</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-critical">{verifiedCount}</p>
        </div>
        <div className="panel p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Critical (page)</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-critical">{criticalCount}</p>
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
          emptyTitle="No leaked secrets match the current filters"
          search={search.term}
          onSearchChange={search.setTerm}
          searchPlaceholder="Search detector, file, repository, author…"
          toolbar={
            <FilterBar
              items={[
                { id: "kind", label: "Kind", value: String(filters.filters.kind), options: kindOptions, onChange: (v) => filters.setFilter("kind", v) },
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
          onRowClick={setActive}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          bulkActions={(ids) => (
            <>
              <ActionButton variant="outline" size="sm" className="h-7 text-xs text-critical" permission={Permission.SecurityTriage} confirm={{ title: "Revoke selected secrets?", description: "Applications using these credentials will lose access immediately.", actionLabel: "Revoke", destructive: true }} onAction={() => applyAction("revoke", "revoked")} aria-label="Revoke selected secrets">
                <Ban className="size-3.5" /> Revoke
              </ActionButton>
              <ActionButton variant="outline" size="sm" className="h-7 text-xs" permission={Permission.SecurityTriage} onAction={() => applyAction("rotate", "rotated")} aria-label="Rotate selected secrets">
                <RefreshCcw className="size-3.5" /> Rotate
              </ActionButton>
              <ActionButton variant="outline" size="sm" className="h-7 text-xs text-muted-foreground" permission={Permission.SecurityTriage} onAction={() => applyAction("false-positive", "marked as false positive")} aria-label="Mark selected secrets as false positive">
                <CheckCircle2 className="size-3.5" /> False positive
              </ActionButton>
              <span className="text-[11px] text-muted-foreground">{ids.length} selected</span>
            </>
          )}
        />

        <div className="hidden min-h-[420px] xl:block">
          {active ? (
            <InspectorPanel title={active.detector} subtitle={active.filePath} onClose={() => setActive(null)} className="rounded-lg border">
              <div className="space-y-4">
                <PropertyPanel
                  columns={2}
                  rows={[
                    { label: "Kind", value: <ToneBadge tone="muted"><KeyRound className="mr-1 size-3" />{titleCase(active.kind)}</ToneBadge> },
                    { label: "Severity", value: <SeverityBadge severity={active.severity} /> },
                    { label: "Status", value: <StatusBadge kind="issue" status={active.status} /> },
                    { label: "Verified live", value: active.verified ? "Yes" : "No" },
                    { label: "Entropy", value: active.entropy.toFixed(2) },
                    { label: "Line", value: String(active.line) },
                    { label: "Author", value: active.author },
                    { label: "Commit", value: <span className="font-mono text-xs">{active.commitSha.slice(0, 10)}</span> },
                  ]}
                />
                <div>
                  <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Masked value</p>
                  <p className="rounded-md border border-border bg-muted/40 p-2 font-mono text-xs">{active.maskedValue}</p>
                </div>
              </div>
            </InspectorPanel>
          ) : (
            <div className="panel grid h-full place-items-center p-6 text-center text-xs text-muted-foreground">
              Select a detection to review evidence and remediation.
            </div>
          )}
        </div>
      </div>
    </ManagementLayout>
  );
}
