import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { DataGrid, ToneBadge, type DataGridColumn } from "@/shared/components";
import { formatBytes, formatDateTime } from "@/shared/utils/format";
import type { ReleaseEvidence } from "@/services/release/types";
import { currentAssessmentQuery, evidenceQuery } from "../queries";

export function EvidencePage() {
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const evidence = useQuery({ ...evidenceQuery(id, { page, pageSize: 12, search }), enabled: Boolean(id) });

  const columns: DataGridColumn<ReleaseEvidence>[] = [
    {
      id: "title",
      header: "Evidence",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.title}</p>
          <p className="truncate font-mono text-[10px] text-muted-foreground">{row.reference}</p>
        </div>
      ),
    },
    { id: "kind", header: "Kind", cell: (row) => <ToneBadge tone="info">{row.kind}</ToneBadge> },
    {
      id: "dimension",
      header: "Dimension",
      hideBelow: "md",
      cell: (row) => <span className="text-xs capitalize">{row.dimension.replace("-", " ")}</span>,
    },
    { id: "size", header: "Size", align: "right", hideBelow: "sm", cell: (row) => <span className="font-mono text-xs">{formatBytes(row.sizeBytes)}</span> },
    { id: "hash", header: "SHA-256", hideBelow: "xl", cell: (row) => <span className="font-mono text-[10px] text-muted-foreground">{row.hash}</span> },
    {
      id: "captured",
      header: "Captured",
      align: "right",
      hideBelow: "lg",
      cell: (row) => (
        <span className="font-mono text-[10px] text-muted-foreground">
          {formatDateTime(row.capturedAt)} · {row.capturedBy}
        </span>
      ),
    },
  ];

  return (
    <ManagementLayout
      title="Release Evidence"
      description="Immutable, hash-verified artifacts backing every readiness claim in the certificate."
    >
      <DataGrid
        columns={columns}
        rows={evidence.data?.items}
        rowKey={(row) => row.id}
        isLoading={evidence.isLoading}
        isError={evidence.isError}
        onRetry={() => evidence.refetch()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search evidence, references, authors…"
        page={page}
        pageSize={12}
        total={evidence.data?.total ?? 0}
        onPageChange={setPage}
        emptyTitle="No evidence captured"
      />
    </ManagementLayout>
  );
}
