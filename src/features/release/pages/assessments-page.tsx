import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManagementLayout } from "@/shared/layouts";
import { DataGrid, ToneBadge, type DataGridColumn } from "@/shared/components";
import { formatDate, relativeTime, titleCase } from "@/shared/utils/format";
import type { ReleaseAssessment } from "@/services/release/types";
import { assessmentService } from "@/services/release";
import { ExportFormat, SortDirection } from "@/shared/enums";
import { assessmentFacetsQuery, assessmentsQuery } from "../queries";

const statusTone = (status: ReleaseAssessment["status"]) =>
  status === "released" || status === "approved"
    ? "success"
    : status === "blocked" || status === "rejected" || status === "rolled-back"
      ? "critical"
      : status === "awaiting-approval"
        ? "info"
        : "medium";

export function AssessmentsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortDir, setSortDir] = useState<SortDirection>(SortDirection.Desc);
  const [selected, setSelected] = useState<string[]>([]);

  const query = useQuery(assessmentsQuery({ page, pageSize: 12, search, sortBy, sortDir }));
  const facets = useQuery(assessmentFacetsQuery());

  const columns: DataGridColumn<ReleaseAssessment>[] = [
    {
      id: "name",
      header: "Assessment",
      sortKey: "name",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="truncate font-mono text-[10px] text-muted-foreground">
            {row.projectName} · {row.branch}
          </p>
        </div>
      ),
    },
    { id: "version", header: "Version", sortKey: "version", cell: (row) => <span className="font-mono text-xs">v{row.version}</span> },
    {
      id: "environment",
      header: "Environment",
      hideBelow: "md",
      cell: (row) => <span className="text-xs capitalize">{row.environment}</span>,
    },
    {
      id: "type",
      header: "Type",
      hideBelow: "lg",
      cell: (row) => <span className="text-xs">{titleCase(row.applicationType.replace("-", " "))}</span>,
    },
    { id: "status", header: "Status", cell: (row) => <ToneBadge tone={statusTone(row.status)}>{row.status.replace("-", " ")}</ToneBadge> },
    {
      id: "score",
      header: "Readiness",
      align: "right",
      sortKey: "readinessScore",
      cell: (row) => (
        <span className={row.readinessScore >= 85 ? "text-success" : row.readinessScore >= 70 ? "text-medium" : "text-critical"}>
          {row.readinessScore}
        </span>
      ),
    },
    {
      id: "blocking",
      header: "Blocking",
      align: "right",
      hideBelow: "sm",
      cell: (row) => <span className={row.blockingIssues ? "text-critical" : "text-muted-foreground"}>{row.blockingIssues}</span>,
    },
    {
      id: "target",
      header: "Target date",
      align: "right",
      hideBelow: "lg",
      sortKey: "targetDate",
      cell: (row) => (
        <span className="font-mono text-[11px] text-muted-foreground">
          {formatDate(row.targetDate)}
          <span className="ml-1.5">{relativeTime(row.updatedAt)}</span>
        </span>
      ),
    },
  ];

  return (
    <ManagementLayout
      title="Release Assessments"
      description="Every release candidate under evaluation, with its live readiness score and blocking gate count."
      actions={
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => assessmentService.export({ search, sortBy, sortDir }, ExportFormat.Csv)}
          >
            <Download className="size-3.5" /> Export
          </Button>
          <Button size="sm">
            <Plus className="size-3.5" /> New assessment
          </Button>
        </div>
      }
      toolbar={
        <div className="flex flex-wrap gap-2">
          {facets.data?.statuses.map((s) => (
            <div key={s.value} className="panel px-3 py-1.5">
              <span className="text-xs capitalize text-muted-foreground">{s.value.replace("-", " ")}</span>
              <span className="ml-2 font-mono text-xs font-semibold tabular-nums">{s.count}</span>
            </div>
          ))}
        </div>
      }
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search assessments, projects, versions…"
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={(field) => {
          setSortDir(field === sortBy && sortDir === SortDirection.Desc ? SortDirection.Asc : SortDirection.Desc);
          setSortBy(field);
        }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        page={page}
        pageSize={12}
        total={query.data?.total ?? 0}
        onPageChange={setPage}
        emptyTitle="No assessments"
        emptyDescription="Create a release assessment to start the readiness evaluation."
      />
    </ManagementLayout>
  );
}
