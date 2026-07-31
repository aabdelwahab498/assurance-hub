import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, FileBarChart, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PageHeader, PageState, ToneBadge } from "@/shared/components";
import { downloadBlob } from "@/shared/utils/file";
import { formatBytes, formatDateTime } from "@/shared/utils/format";
import { ExportFormat } from "@/shared/enums";
import { remediationReportService } from "@/services/remediation";
import { RemediationReportKind } from "@/services/remediation/types";
import type { RemediationReport } from "@/services/remediation/types";
import { remediationReportsQuery } from "../queries";

const kindDescriptions: Record<RemediationReportKind, string> = {
  [RemediationReportKind.Developer]: "Per-developer fix activity, code samples and outstanding tasks.",
  [RemediationReportKind.Security]: "Security-relevant findings, CVSS-style severity and remediation status.",
  [RemediationReportKind.Executive]: "High-level KPIs, risk trend and business impact for leadership.",
  [RemediationReportKind.RootCause]: "Root-cause trees and contributing factors across recurring findings.",
  [RemediationReportKind.TechnicalDebt]: "Technical debt hours, hotspots and payoff estimates.",
  [RemediationReportKind.FixProgress]: "Fix proposal, verification and acceptance velocity over time.",
  [RemediationReportKind.Regression]: "Regression risk, side effects and retesting coverage per fix.",
};

const kindLabel = (kind: RemediationReportKind) =>
  kind.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const formatOptions: { value: ExportFormat; label: string }[] = [
  { value: ExportFormat.Pdf, label: "PDF" },
  { value: ExportFormat.Xlsx, label: "XLSX" },
  { value: ExportFormat.Csv, label: "CSV" },
];

function GenerateReportDialog({ onGenerated }: { onGenerated: () => void }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<RemediationReportKind>(RemediationReportKind.Developer);
  const [format, setFormat] = useState<ExportFormat>(ExportFormat.Pdf);
  const [generating, setGenerating] = useState(false);

  const generate = async () => {
    setGenerating(true);
    try {
      const report = await remediationReportService.generate(kind, format);
      onGenerated();
      toast.success(`${report.title} generated`, { description: "Available now in the report catalogue." });
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-3.5" /> Generate report
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate report</DialogTitle>
          <DialogDescription>Choose a report kind and export format to add to the catalogue.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Report kind</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as RemediationReportKind)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(RemediationReportKind).map((k) => (
                  <SelectItem key={k} value={k}>
                    {kindLabel(k)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">{kindDescriptions[kind]}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Export format</Label>
            <Select value={format} onValueChange={(v) => setFormat(v as ExportFormat)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {formatOptions.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={generating}>
            Cancel
          </Button>
          <Button size="sm" onClick={generate} disabled={generating}>
            {generating && <Loader2 className="size-3.5 animate-spin" />}
            Generate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ReportsPage() {
  const qc = useQueryClient();
  const query = useQuery(remediationReportsQuery({ pageSize: 60, sortBy: "generatedAt", sortDir: "desc" }));
  const [downloadingId, setDownloadingId] = useState<string | undefined>();
  const items = query.data?.items ?? [];

  const invalidate = () => qc.invalidateQueries({ queryKey: ["remediation", "reports"] });

  const download = async (report: RemediationReport) => {
    setDownloadingId(report.id);
    try {
      const blob = await remediationReportService.export(report.id, report.format);
      downloadBlob(blob, `${report.title.toLowerCase().replace(/\s+/g, "-")}.${report.format}`);
      toast.success(`Downloading ${report.title}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed");
    } finally {
      setDownloadingId(undefined);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        description="Generated remediation reports across developer, security, executive and technical-debt views."
        actions={<GenerateReportDialog onGenerated={invalidate} />}
      />

      <PageState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={items.length === 0}
        emptyTitle="No reports generated yet"
        emptyDescription="Generate a report to see it appear in the catalogue."
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((report) => (
            <div key={report.id} className="panel flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
                  <FileBarChart className="size-4" />
                </div>
                <ToneBadge tone="muted">{kindLabel(report.kind)}</ToneBadge>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{report.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{report.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {report.sections.slice(0, 4).map((s) => (
                  <Badge key={s} variant="outline" className="text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="uppercase">{report.format}</span>
                <span>{formatBytes(report.sizeKb * 1024)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Generated {formatDateTime(report.generatedAt)} by {report.generatedBy}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-auto"
                disabled={downloadingId === report.id}
                onClick={() => download(report)}
              >
                {downloadingId === report.id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
                Download
              </Button>
            </div>
          ))}
        </div>
      </PageState>
    </div>
  );
}
