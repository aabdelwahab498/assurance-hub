import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Download, ExternalLink, ShieldOff, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataGrid, FilterBar, PromptDialog, SeverityBadge, StatusBadge, type DataGridColumn } from "@/shared/components";
import { useQueryParams } from "@/shared/hooks";
import { relativeTime } from "@/shared/utils/format";
import { vulnerabilityService } from "@/services/security";
import type { SecurityDomain, Vulnerability } from "@/services/security/types";
import { domainFindingsQuery, vulnerabilityFacetsQuery } from "../queries";

const severityOptions = ["critical", "high", "medium", "low"].map((v) => ({ label: v, value: v }));
const statusOptions = ["open", "triaged", "in-progress", "resolved", "ignored"].map((v) => ({ label: v, value: v }));

/**
 * Findings grid shared by every domain security workspace. Adds selection and
 * bulk actions (assign, status change, suppress, export) on top of the
 * read-only FindingsTable used by the Vulnerability Explorer.
 */
export function DomainFindingsGrid({ domain, title = "Findings" }: { domain: SecurityDomain; title?: string }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { severity: "all", status: "all", environment: "all" },
    defaultSortBy: "cvssScore",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(domainFindingsQuery(domain, params));

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["security", "domain", domain, "findings"] });
    queryClient.invalidateQueries({ queryKey: ["security", "vulns", "facets"] });
  };

  // TODO(api): replace with POST /api/security/{domain}/findings/status once the
  // ASP.NET Core endpoint exists — optimistic update against the domain findings cache today.
  const bulkStatus = async (status: Parameters<typeof vulnerabilityService.bulkUpdateStatus>[1]) => {
    queryClient.setQueryData(domainFindingsQuery(domain, params).queryKey, (old: unknown) => {
      const data = old as { items: Vulnerability[]; total: number; page: number; pageSize: number } | undefined;
      if (!data) return data;
      return { ...data, items: data.items.map((v) => (selected.includes(v.id) ? { ...v, status } : v)) };
    });
    await vulnerabilityService.bulkUpdateStatus(selected, status);
    toast.success(`${selected.length} finding${selected.length === 1 ? "" : "s"} marked ${status.replace("-", " ")}`);
    setSelected([]);
    invalidate();
  };

  // TODO(api): replace with POST /api/security/{domain}/findings/assign once available.
  const assign = async (assignee: string) => {
    queryClient.setQueryData(domainFindingsQuery(domain, params).queryKey, (old: unknown) => {
      const data = old as { items: Vulnerability[]; total: number; page: number; pageSize: number } | undefined;
      if (!data) return data;
      return { ...data, items: data.items.map((v) => (selected.includes(v.id) ? { ...v, assignee } : v)) };
    });
    await vulnerabilityService.assign(selected, assignee);
    toast.success(`${selected.length} finding${selected.length === 1 ? "" : "s"} assigned to ${assignee}`);
    setSelected([]);
    invalidate();
  };

  const onExport = async () => {
    const blob = await vulnerabilityService.export(params, "csv");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${domain}-findings.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Findings exported as CSV");
  };

  const columns = useMemo<DataGridColumn<Vulnerability>[]>(
    () => [
      {
        id: "key",
        header: "Finding",
        sortKey: "key",
        cell: (row) => (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-muted-foreground">{row.key}</span>
              <SeverityBadge severity={row.severity} />
            </div>
            <Link
              to="/security/vulnerabilities/$findingId"
              params={{ findingId: row.id }}
              className="mt-0.5 block truncate text-[13px] font-medium text-foreground hover:text-primary"
            >
              {row.title}
            </Link>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{row.location}</p>
          </div>
        ),
      },
      {
        id: "cvss",
        header: "CVSS",
        sortKey: "cvssScore",
        align: "right",
        width: "80px",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.cvssScore.toFixed(1)}</span>,
      },
      {
        id: "cwe",
        header: "CWE / OWASP",
        hideBelow: "lg",
        cell: (row) => (
          <div className="font-mono text-[11px] text-muted-foreground">
            <div>{row.cwe}</div>
            <div>{row.owasp}</div>
          </div>
        ),
      },
      {
        id: "asset",
        header: "Asset",
        sortKey: "assetName",
        hideBelow: "md",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-xs text-foreground">{row.assetName}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.projectName} · {row.environment}
            </p>
          </div>
        ),
      },
      { id: "status", header: "Status", sortKey: "status", cell: (row) => <StatusBadge kind="issue" status={row.status} /> },
      {
        id: "assignee",
        header: "Owner",
        hideBelow: "xl",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.assignee ?? "Unassigned"}</span>,
      },
      {
        id: "seen",
        header: "Last seen",
        sortKey: "lastSeenAt",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="text-xs text-muted-foreground">{relativeTime(row.lastSeenAt)}</span>,
      },
    ],
    [],
  );

  return (
    <>
    <DataGrid
      columns={columns}
      rows={query.data?.items}
      rowKey={(row) => row.id}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      emptyTitle={`No ${title.toLowerCase()} match the current filters`}
      emptyDescription="Adjust severity, status or search to widen the result set."
      search={search.term}
      onSearchChange={search.setTerm}
      searchPlaceholder="Search title, CWE, asset, location…"
      toolbar={
        <>
          <FilterBar
            items={[
              { id: "severity", label: "Severity", value: String(filters.filters.severity), options: severityOptions, onChange: (v) => filters.setFilter("severity", v) },
              { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
            ]}
            onReset={filters.reset}
          />
          <Button variant="outline" size="sm" className="ml-auto h-9 text-xs" onClick={onExport} aria-label="Export findings as CSV">
            <Download className="size-3.5" /> Export
          </Button>
        </>
      }
      sortBy={sorting.sortBy}
      sortDir={sorting.sortDir}
      onSortChange={sorting.toggle}
      page={pagination.page}
      pageSize={pagination.pageSize}
      total={query.data?.total ?? 0}
      onPageChange={pagination.setPage}
      selectable
      selected={selected}
      onSelectedChange={setSelected}
      bulkActions={(ids) => (
        <>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setAssignOpen(true)} aria-label="Assign selected findings">
            <UserPlus className="size-3.5" /> Assign
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => bulkStatus("in-progress")} aria-label="Move selected findings to in progress">
            Set in progress
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs text-success" onClick={() => bulkStatus("resolved")} aria-label="Mark selected findings resolved">
            <CheckCircle2 className="size-3.5" /> Resolve
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => bulkStatus("ignored")} aria-label="Suppress selected findings">
            <ShieldOff className="size-3.5" /> Suppress
          </Button>
          <span className="text-[11px] text-muted-foreground">{ids.length} selected</span>
        </>
      )}
      rowActions={(row) => (
        <Button asChild variant="ghost" size="icon" className="size-7">
          <Link to="/security/vulnerabilities/$findingId" params={{ findingId: row.id }} aria-label="Open finding">
            <ExternalLink className="size-3.5" />
          </Link>
        </Button>
      )}
    />
  <PromptDialog
      open={assignOpen}
      onOpenChange={setAssignOpen}
      title="Assign findings"
      description={`${selected.length} finding(s) will be assigned to the owner you enter.`}
      label="Assignee"
      placeholder="e.g. sara.hassan@northwind.io"
      confirmLabel="Assign"
      onSubmit={(v) => assign(v)}
    />
    </>
  );
}
