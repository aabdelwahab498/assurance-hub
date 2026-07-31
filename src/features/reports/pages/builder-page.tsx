import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageState, PropertyPanel, ToneBadge } from "@/shared/components";
import { titleCase } from "@/shared/utils/format";
import { Permission, ExportFormat } from "@/shared/enums";
import { generatedReportService } from "@/services/reports";
import { reportCatalogueQuery, reportPreviewQuery } from "../queries";
import { moduleLabels } from "../lib";

export function ReportBuilderPage() {
  const catalogue = useQuery(reportCatalogueQuery());
  const qc = useQueryClient();
  const [reportId, setReportId] = useState<string | undefined>();
  const [format, setFormat] = useState<string | undefined>();
  const [generating, setGenerating] = useState(false);

  const report = useMemo(
    () => catalogue.data?.find((r) => r.id === reportId) ?? catalogue.data?.[0],
    [catalogue.data, reportId],
  );
  const activeFormat = format ?? report?.formats[0];

  const preview = useQuery({ ...reportPreviewQuery(report?.id ?? ""), enabled: Boolean(report) });

  const generate = async () => {
    if (!report || !activeFormat) return;
    setGenerating(true);
    try {
      await generatedReportService.generate(report.id, activeFormat as ExportFormat);
      await qc.invalidateQueries({ queryKey: ["reports", "generated"] });
      toast.success(`${report.name} queued as ${activeFormat.toUpperCase()}`, {
        description: "Track progress in the Generated History tab.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <PageState
      isLoading={catalogue.isPending}
      isError={catalogue.isError}
      error={catalogue.error}
      onRetry={() => catalogue.refetch()}
      permission={Permission.ReportRead}
      isEmpty={(catalogue.data ?? []).length === 0}
      emptyTitle="No report definitions available"
    >
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="panel space-y-3 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Select a report</p>
          <div className="space-y-1">
            {(catalogue.data ?? []).map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  setReportId(r.id);
                  setFormat(undefined);
                }}
                className={`flex w-full flex-col gap-0.5 rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                  report?.id === r.id
                    ? "border-ring/50 bg-accent text-accent-foreground"
                    : "border-transparent hover:bg-accent/40"
                }`}
              >
                <span className="font-medium">{r.name}</span>
                <span className="text-[10px] text-muted-foreground">{moduleLabels[r.module]}</span>
              </button>
            ))}
          </div>
        </div>

        {report && (
          <div className="space-y-4">
            <div className="panel space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">{report.name}</h2>
                  <p className="mt-1 max-w-lg text-xs text-muted-foreground">{report.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={activeFormat} onValueChange={setFormat}>
                    <SelectTrigger className="h-9 w-[120px] text-xs" aria-label="Export format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {report.formats.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={generate} disabled={generating}>
                    {generating ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
                    Generate
                  </Button>
                </div>
              </div>
              <PropertyPanel
                columns={2}
                rows={[
                  { label: "Module", value: moduleLabels[report.module] },
                  { label: "Audience", value: titleCase(report.audience) },
                  { label: "Type", value: titleCase(report.type) },
                  {
                    label: "Last generated",
                    value: report.lastGeneratedAt ? new Date(report.lastGeneratedAt).toLocaleString() : "Never",
                  },
                ]}
              />
            </div>

            <div className="panel p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Section preview</h3>
                <ToneBadge tone="muted">{report.sections.length} sections</ToneBadge>
              </div>
              <PageState
                isLoading={preview.isPending}
                isError={preview.isError}
                onRetry={() => preview.refetch()}
                isEmpty={!preview.isPending && (preview.data?.sections.length ?? 0) === 0}
                skeleton="spinner"
              >
                <div className="space-y-3">
                  {preview.data?.sections.map((section) => (
                    <div key={section.title} className="rounded-md border border-border p-3">
                      <p className="text-sm font-semibold text-foreground">{section.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{section.summary}</p>
                    </div>
                  ))}
                </div>
              </PageState>
            </div>
          </div>
        )}
      </div>
    </PageState>
  );
}
