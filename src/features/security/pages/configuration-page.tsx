import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck, ShieldOff, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataGrid,
  Drawer,
  FilterBar,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { titleCase } from "@/shared/utils/format";
import type { ConfigurationCheck } from "@/services/security/types";
import { configurationChecksQuery, configurationTargetsQuery } from "../queries";

const statusTone: Record<ConfigurationCheck["status"], "success" | "critical" | "medium"> = {
  pass: "success",
  fail: "critical",
  warn: "medium",
};

const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: titleCase(v), value: v }));
const statusOptions = ["pass", "fail", "warn"].map((v) => ({ label: titleCase(v), value: v }));
const groupOptions = ["headers", "https", "tls", "cookies", "cors", "csp", "hsts", "referrer", "permissions"].map((v) => ({
  label: v.toUpperCase(),
  value: v,
}));

export function ConfigurationPage() {
  const client = useQueryClient();
  const [open, setOpen] = useState<ConfigurationCheck | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const { search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { status: "all", severity: "all", group: "all", target: "all" },
    defaultSortBy: "severity",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const targets = useQuery(configurationTargetsQuery());
  const targetOptions = (targets.data ?? []).map((t) => ({ label: t, value: t }));

  const target = String(filters.filters.target) === "all" ? undefined : String(filters.filters.target);
  const query = useQuery(configurationChecksQuery(target));
  const queryKey = ["security", "config", target ?? "all"];

  const filtered = useMemo(() => {
    let items = query.data ?? [];
    const term = search.debouncedTerm?.trim().toLowerCase();
    if (term) {
      items = items.filter((c) =>
        `${c.name} ${c.target} ${c.expected} ${c.actual}`.toLowerCase().includes(term),
      );
    }
    if (filters.filters.status !== "all") items = items.filter((c) => c.status === filters.filters.status);
    if (filters.filters.severity !== "all") items = items.filter((c) => c.severity === filters.filters.severity);
    if (filters.filters.group !== "all") items = items.filter((c) => c.group === filters.filters.group);
    const dir = sorting.sortDir === "desc" ? -1 : 1;
    const key = sorting.sortBy as keyof ConfigurationCheck;
    items = [...items].sort((a, b) => String(a[key]).localeCompare(String(b[key])) * dir);
    return items;
  }, [query.data, search.debouncedTerm, filters.filters, sorting.sortBy, sorting.sortDir]);

  const pageSize = pagination.pageSize;
  const total = filtered.length;
  const paged = filtered.slice((pagination.page - 1) * pageSize, pagination.page * pageSize);

  function mutateStatus(ids: string[], status: ConfigurationCheck["status"], label: string) {
    client.setQueryData<ConfigurationCheck[]>(queryKey, (prev) =>
      prev ? prev.map((c) => (ids.includes(c.id) ? { ...c, status } : c)) : prev,
    );
    if (open && ids.includes(open.id)) setOpen((o) => (o ? { ...o, status } : o));
    setSelected([]);
    toast.success(`${ids.length} ${ids.length === 1 ? "check" : "checks"} ${label}.`);
  }

  const columns = useMemo<DataGridColumn<ConfigurationCheck>[]>(
    () => [
      {
        id: "name",
        header: "Check",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.target}</p>
          </div>
        ),
      },
      { id: "group", header: "Benchmark", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{row.group.toUpperCase()}</ToneBadge> },
      { id: "severity", header: "Severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "status", header: "Status", cell: (row) => <ToneBadge tone={statusTone[row.status]}>{titleCase(row.status)}</ToneBadge> },
      {
        id: "actions",
        header: "",
        align: "right",
        cell: (row) =>
          row.status !== "pass" ? (
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="size-7 text-success"
                aria-label={`Remediate ${row.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  mutateStatus([row.id], "pass", "remediated");
                }}
              >
                <ShieldCheck className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground"
                aria-label={`Suppress ${row.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  mutateStatus([row.id], "warn", "suppressed");
                }}
              >
                <ShieldOff className="size-4" />
              </Button>
            </div>
          ) : null,
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Configuration"
      description="Misconfiguration checks across headers, TLS, cookies and platform benchmarks."
    >
      <DataGrid
        columns={columns}
        rows={paged}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No configuration checks match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search checks, targets…"
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => mutateStatus(ids, "pass", "remediated")}>
              <Wrench className="size-3.5" /> Remediate
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => mutateStatus(ids, "warn", "suppressed")}>
              <ShieldOff className="size-3.5" /> Suppress
            </Button>
          </>
        )}
        toolbar={
          <FilterBar
            items={[
              { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
              { id: "severity", label: "Severity", value: String(filters.filters.severity), options: severityOptions, onChange: (v) => filters.setFilter("severity", v) },
              { id: "group", label: "Benchmark", value: String(filters.filters.group), options: groupOptions, onChange: (v) => filters.setFilter("group", v) },
              { id: "target", label: "Target", value: String(filters.filters.target), options: targetOptions, onChange: (v) => filters.setFilter("target", v) },
            ]}
            onReset={filters.reset}
          />
        }
        sortBy={sorting.sortBy}
        sortDir={sorting.sortDir}
        onSortChange={sorting.toggle}
        page={pagination.page}
        pageSize={pageSize}
        total={total}
        onPageChange={pagination.setPage}
        onRowClick={setOpen}
      />

      <Drawer
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.name ?? ""}
        description={open?.target}
        width={480}
      >
        {open && (
          <div className="space-y-4">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Status", value: <ToneBadge tone={statusTone[open.status]}>{titleCase(open.status)}</ToneBadge> },
                { label: "Severity", value: <SeverityBadge severity={open.severity} /> },
                { label: "Benchmark", value: open.group.toUpperCase() },
                { label: "Target", value: open.target },
              ]}
            />
            <div>
              <h3 className="mb-1 text-sm font-semibold">Expected</h3>
              <p className="rounded-md border border-border bg-muted/40 p-2 font-mono text-xs">{open.expected}</p>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Actual</h3>
              <p className="rounded-md border border-border bg-muted/40 p-2 font-mono text-xs">{open.actual}</p>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Remediation steps</h3>
              <p className="text-xs text-muted-foreground">{open.guidance}</p>
            </div>
            {open.status !== "pass" && (
              <div className="flex gap-2 border-t border-border pt-3">
                <Button size="sm" className="flex-1" onClick={() => mutateStatus([open.id], "pass", "remediated")}>
                  <ShieldCheck className="size-3.5" /> Remediate
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={() => mutateStatus([open.id], "warn", "suppressed")}>
                  <ShieldOff className="size-3.5" /> Suppress
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
