import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManagementLayout } from "@/shared/layouts";
import { DataGrid, SeverityBadge, type DataGridColumn } from "@/shared/components";
import { CheckStatusBadge } from "@/shared/components/release";
import { relativeTime } from "@/shared/utils/format";
import { ExportFormat } from "@/shared/enums";
import type { CriteriaCheck } from "@/services/release/types";
import {
  criteriaChecksQuery,
  criteriaServices,
  criteriaSummaryQuery,
  currentAssessmentQuery,
  type CriteriaFamily,
} from "../queries";

export function CriteriaPage({
  family,
  title,
  description,
  extra,
}: {
  family: CriteriaFamily;
  title: string;
  description: string;
  extra?: (assessmentId: string) => React.ReactNode;
}) {
  const client = useQueryClient();
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const checks = useQuery({
    ...criteriaChecksQuery(family, id, { page, pageSize: 12, search }),
    enabled: Boolean(id),
  });
  const summary = useQuery({ ...criteriaSummaryQuery(family, id), enabled: Boolean(id) });

  const columns: DataGridColumn<CriteriaCheck>[] = [
    {
      id: "label",
      header: "Check",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.label}</p>
          <p className="truncate text-[11px] text-muted-foreground">{row.description}</p>
        </div>
      ),
    },
    { id: "group", header: "Group", hideBelow: "md", cell: (row) => <span className="text-xs">{row.group}</span> },
    { id: "standard", header: "Standard", hideBelow: "lg", cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.standard ?? "—"}</span> },
    { id: "severity", header: "Severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
    { id: "status", header: "Status", cell: (row) => <CheckStatusBadge status={row.status} /> },
    { id: "score", header: "Score", align: "right", cell: (row) => <span className="font-mono text-xs tabular-nums">{row.score}</span> },
    { id: "owner", header: "Owner", align: "right", hideBelow: "lg", cell: (row) => (
      <span className="text-[11px] text-muted-foreground">
        {row.owner} · {relativeTime(row.updatedAt)}
      </span>
    ) },
  ];

  return (
    <ManagementLayout
      title={title}
      description={description}
      actions={
        <Button variant="outline" size="sm" onClick={() => criteriaServices[family].export(id, ExportFormat.Csv)}>
          <Download className="size-3.5" /> Export
        </Button>
      }
      toolbar={
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: "Score", value: summary.data?.score ?? 0 },
            { label: "Passed", value: summary.data?.passed ?? 0 },
            { label: "Warnings", value: summary.data?.warned ?? 0 },
            { label: "Failed", value: summary.data?.failed ?? 0 },
            { label: "Total checks", value: summary.data?.total ?? 0 },
          ].map((s) => (
            <div key={s.label} className="panel p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
              <p className="text-xl font-semibold tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
      }
    >
      {extra?.(id)}

      {summary.data && summary.data.groups.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summary.data.groups.map((g) => (
            <div key={g.group} className="panel p-3">
              <div className="flex items-center justify-between">
                <p className="truncate text-xs font-medium">{g.group}</p>
                <span className="font-mono text-xs tabular-nums">{g.score}</span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${g.score}%` }} />
              </div>
              <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                {g.passed}/{g.total} passing
              </p>
            </div>
          ))}
        </div>
      )}

      <DataGrid
        columns={columns}
        rows={checks.data?.items}
        rowKey={(row) => row.id}
        isLoading={checks.isLoading}
        isError={checks.isError}
        onRetry={() => checks.refetch()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search checks, standards, owners…"
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              criteriaServices[family].updateStatus(selected, "pass").then(() => {
                setSelected([]);
                client.invalidateQueries({ queryKey: ["release", "criteria", family] });
              })
            }
          >
            Mark as passing
          </Button>
        }
        page={page}
        pageSize={12}
        total={checks.data?.total ?? 0}
        onPageChange={setPage}
        emptyTitle="No checks in this category"
      />
    </ManagementLayout>
  );
}
