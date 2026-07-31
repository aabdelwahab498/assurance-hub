import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataGrid,
  Drawer,
  ErrorState,
  LoadingState,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { cn } from "@/lib/utils";
import { formatDateTime, titleCase } from "@/shared/utils/format";
import type { ComplianceControl, ComplianceFramework } from "@/services/security/types";
import { controlsQuery, evidenceQuery, frameworksQuery } from "../queries";

const controlStatusTone: Record<ComplianceControl["status"], "success" | "critical" | "medium" | "muted"> = {
  passed: "success",
  failed: "critical",
  partial: "medium",
  "not-applicable": "muted",
};

const frameworkStatusTone: Record<ComplianceFramework["status"], "success" | "critical" | "medium"> = {
  compliant: "success",
  "at-risk": "medium",
  "non-compliant": "critical",
};

function exportControlsCsv(framework: ComplianceFramework, controls: ComplianceControl[]) {
  const header = ["code", "title", "status", "severity", "owner", "findingKeys"];
  const rows = controls.map((c) =>
    [c.code, c.title, c.status, c.severity, c.owner, c.findingKeys.join(" ")]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(","),
  );
  const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${framework.name.replace(/\s+/g, "-").toLowerCase()}-controls.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CompliancePage() {
  const frameworks = useQuery(frameworksQuery());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [openControl, setOpenControl] = useState<ComplianceControl | null>(null);

  const activeFramework = frameworks.data?.find((f) => f.id === activeId) ?? frameworks.data?.[0];
  const controls = useQuery({ ...controlsQuery(activeFramework?.id ?? ""), enabled: Boolean(activeFramework) });
  const evidence = useQuery({
    ...evidenceQuery({ filters: { findingKey: openControl?.findingKeys[0] ?? "" } }),
    enabled: Boolean(openControl?.findingKeys.length),
  });

  const columns = useMemo<DataGridColumn<ComplianceControl>[]>(
    () => [
      { id: "code", header: "Control", width: "140px", cell: (row) => <span className="font-mono text-xs font-medium">{row.code}</span> },
      {
        id: "title",
        header: "Requirement",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.description}</p>
          </div>
        ),
      },
      { id: "status", header: "Status", cell: (row) => <ToneBadge tone={controlStatusTone[row.status]}>{titleCase(row.status)}</ToneBadge> },
      { id: "severity", header: "Severity", hideBelow: "md", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "owner", header: "Owner", hideBelow: "lg", cell: (row) => <span className="text-xs">{row.owner}</span> },
      {
        id: "evidence",
        header: "Evidence",
        align: "right",
        cell: (row) => (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            disabled={!row.findingKeys.length}
            onClick={(e) => {
              e.stopPropagation();
              setOpenControl(row);
            }}
          >
            {row.findingKeys.length} linked
          </Button>
        ),
      },
    ],
    [],
  );

  if (frameworks.isLoading) return <LoadingState label="Loading compliance frameworks…" />;
  if (frameworks.isError) return <ErrorState onRetry={() => frameworks.refetch()} />;

  return (
    <ManagementLayout
      title="Compliance"
      description="Framework coverage, per-control status and the evidence backing every attestation."
      actions={
        activeFramework && (
          <Button
            size="sm"
            variant="outline"
            disabled={!controls.data?.length}
            onClick={() => {
              exportControlsCsv(activeFramework, controls.data ?? []);
              toast.success(`${activeFramework.name} controls exported.`);
            }}
          >
            <FileDown className="size-3.5" /> Export controls
          </Button>
        )
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {frameworks.data?.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setActiveId(f.id)}
            className={cn(
              "panel p-4 text-left transition-colors",
              activeFramework?.id === f.id ? "ring-2 ring-primary" : "hover:bg-accent/40",
            )}
            aria-pressed={activeFramework?.id === f.id}
            aria-label={`View ${f.name} controls`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{f.name}</p>
              <ToneBadge tone={frameworkStatusTone[f.status]}>{titleCase(f.status)}</ToneBadge>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              v{f.version} · assessed {formatDateTime(f.lastAssessedAt)}
            </p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary" style={{ width: `${f.coverage}%` }} />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{f.coverage}% coverage</span>
              <span>
                {f.controlsPassed}/{f.controlsTotal} passed
              </span>
            </div>
          </button>
        ))}
      </div>

      {activeFramework && (
        <DataGrid
          columns={columns}
          rows={controls.data}
          rowKey={(row) => row.id}
          isLoading={controls.isLoading}
          isError={controls.isError}
          onRetry={() => controls.refetch()}
          emptyTitle="No controls defined for this framework"
        />
      )}

      <Drawer
        open={Boolean(openControl)}
        onOpenChange={(o) => !o && setOpenControl(null)}
        title={openControl?.code ?? ""}
        description={openControl?.title}
        width={520}
      >
        {openControl && (
          <div className="space-y-4">
            <PropertyPanel
              rows={[
                { label: "Status", value: <ToneBadge tone={controlStatusTone[openControl.status]}>{titleCase(openControl.status)}</ToneBadge> },
                { label: "Severity", value: <SeverityBadge severity={openControl.severity} /> },
                { label: "Owner", value: openControl.owner },
                { label: "Linked findings", value: openControl.findingKeys.join(", ") || "None" },
              ]}
            />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Evidence</h3>
              {evidence.isLoading && <LoadingState label="Loading evidence…" />}
              {!evidence.isLoading && !evidence.data?.items.length && (
                <p className="text-xs text-muted-foreground">No captured evidence for this control's findings.</p>
              )}
              <ul className="space-y-2">
                {evidence.data?.items.map((e) => (
                  <li key={e.id} className="rounded-md border border-border p-3">
                    <p className="text-[13px] font-medium">{e.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {titleCase(e.kind)} · captured {formatDateTime(e.capturedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
