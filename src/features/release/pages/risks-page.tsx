import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { DataGrid, RiskBadge, type DataGridColumn } from "@/shared/components";
import { RiskHeatmap } from "@/shared/components/release";
import { ChartPanel } from "@/features/security/components/charts";
import type { RiskEntry } from "@/services/release/types";
import { RiskDistributionChart } from "../components/charts";
import { currentAssessmentQuery, riskDistributionQuery, riskHeatmapQuery, risksQuery } from "../queries";

export function RisksPage() {
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const risks = useQuery({ ...risksQuery(id, { page, pageSize: 10, search }), enabled: Boolean(id) });
  const heatmap = useQuery({ ...riskHeatmapQuery(id), enabled: Boolean(id) });
  const distribution = useQuery({ ...riskDistributionQuery(id), enabled: Boolean(id) });

  const columns: DataGridColumn<RiskEntry>[] = [
    {
      id: "title",
      header: "Risk",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.title}</p>
          <p className="truncate text-[11px] capitalize text-muted-foreground">{row.dimension.replace("-", " ")}</p>
        </div>
      ),
    },
    { id: "level", header: "Level", cell: (row) => <RiskBadge risk={row.overall} /> },
    { id: "likelihood", header: "L", align: "right", cell: (row) => <span className="font-mono text-xs">{row.likelihood}</span> },
    { id: "business", header: "Business", align: "right", hideBelow: "sm", cell: (row) => <span className="font-mono text-xs">{row.businessImpact}</span> },
    { id: "technical", header: "Technical", align: "right", hideBelow: "md", cell: (row) => <span className="font-mono text-xs">{row.technicalImpact}</span> },
    { id: "operational", header: "Ops", align: "right", hideBelow: "lg", cell: (row) => <span className="font-mono text-xs">{row.operationalImpact}</span> },
    { id: "compliance", header: "Compliance", align: "right", hideBelow: "lg", cell: (row) => <span className="font-mono text-xs">{row.complianceImpact}</span> },
    { id: "mitigation", header: "Mitigation", hideBelow: "xl", cell: (row) => <span className="text-xs text-muted-foreground">{row.mitigation}</span> },
    { id: "owner", header: "Owner", align: "right", hideBelow: "md", cell: (row) => <span className="text-xs text-muted-foreground">{row.owner}</span> },
  ];

  return (
    <ManagementLayout
      title="Risk Assessment"
      description="Likelihood × impact scoring across business, technical, operational and compliance dimensions."
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <RiskHeatmap cells={heatmap.data ?? []} />
        <ChartPanel title="Risk distribution" subtitle="Open risks by severity level" height={260}>
          <RiskDistributionChart data={distribution.data ?? []} />
        </ChartPanel>
      </div>

      <DataGrid
        columns={columns}
        rows={risks.data?.items}
        rowKey={(row) => row.id}
        isLoading={risks.isLoading}
        isError={risks.isError}
        onRetry={() => risks.refetch()}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search risks, owners, mitigations…"
        page={page}
        pageSize={10}
        total={risks.data?.total ?? 0}
        onPageChange={setPage}
        emptyTitle="No risks recorded"
      />
    </ManagementLayout>
  );
}
