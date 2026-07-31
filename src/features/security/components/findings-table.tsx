import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataGrid, FilterBar, SeverityBadge, StatusBadge, type DataGridColumn } from "@/shared/components";
import { useQueryParams } from "@/shared/hooks";
import { relativeTime } from "@/shared/utils/format";
import { issueStatusTone } from "@/shared/utils/mappings";
import { vulnerabilityService } from "@/services/security";
import type { SecurityDomain, Vulnerability } from "@/services/security/types";
import { domainFindingsQuery, vulnerabilitiesQuery } from "../queries";

const severityOptions = ["critical", "high", "medium", "low"].map((v) => ({ label: v, value: v }));
const statusOptions = ["open", "triaged", "in-progress", "resolved", "ignored"].map((v) => ({ label: v, value: v }));

export function FindingsTable({
  domain,
  title = "Findings",
  pageSize = 12,
}: {
  domain?: SecurityDomain;
  title?: string;
  pageSize?: number;
}) {
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { severity: "all", status: "all", environment: "all" },
    defaultSortBy: "cvssScore",
    defaultSortDir: "desc",
    pageSize,
  });

  const query = useQuery(domain ? domainFindingsQuery(domain, params) : vulnerabilitiesQuery(params));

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
      {
        id: "status",
        header: "Status",
        sortKey: "status",
        cell: (row) => <StatusBadge label={row.status} tone={issueStatusTone[row.status]} />,
      },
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

  const onExport = async () => {
    const blob = await vulnerabilityService.export(params, "csv");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${domain ?? "vulnerabilities"}-findings.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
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
          <Button variant="outline" size="sm" className="ml-auto h-9 text-xs" onClick={onExport}>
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
      rowActions={(row) => (
        <Button asChild variant="ghost" size="icon" className="size-7">
          <Link to="/security/vulnerabilities/$findingId" params={{ findingId: row.id }} aria-label="Open finding">
            <ExternalLink className="size-3.5" />
          </Link>
        </Button>
      )}
    />
  );
}
