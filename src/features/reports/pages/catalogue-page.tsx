import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileBarChart, FileDown, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageState, ToneBadge, Drawer, PropertyPanel } from "@/shared/components";
import { titleCase } from "@/shared/utils/format";
import { Permission, ExportFormat } from "@/shared/enums";
import type { ReportDefinition } from "@/services/reports/types";
import { generatedReportService } from "@/services/reports";
import { reportCatalogueQuery, reportPreviewQuery } from "../queries";
import { moduleLabels, reportAudiences, reportModules } from "../lib";

function PreviewDrawer({
  report,
  open,
  onOpenChange,
  onGenerate,
}: {
  report: ReportDefinition | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (report: ReportDefinition, format: ExportFormat) => void;
}) {
  const preview = useQuery({ ...reportPreviewQuery(report?.id ?? ""), enabled: open && Boolean(report) });
  const [format, setFormat] = useState<ExportFormat | undefined>(report?.formats[0]);

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={report?.name ?? "Report preview"}
      description={report?.description}
      width={480}
      footer={
        report && (
          <div className="flex items-center gap-2">
            <Select value={format ?? report.formats[0]} onValueChange={(v) => setFormat(v as ExportFormat)}>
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
            <Button size="sm" onClick={() => onGenerate(report, format ?? report.formats[0])}>
              <FileDown className="size-3.5" /> Generate
            </Button>
          </div>
        )
      }
    >
      {report && (
        <div className="space-y-4">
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
      )}
    </Drawer>
  );
}

export function ReportsCataloguePage() {
  const catalogue = useQuery(reportCatalogueQuery());
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [module, setModule] = useState("all");
  const [audience, setAudience] = useState("all");
  const [previewId, setPreviewId] = useState<string | undefined>();
  const [generatingId, setGeneratingId] = useState<string | undefined>();

  const filtered = useMemo(() => {
    const list = catalogue.data ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (module !== "all" && r.module !== module) return false;
      if (audience !== "all" && r.audience !== audience) return false;
      if (q && !`${r.name} ${r.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalogue.data, search, module, audience]);

  const previewReport = catalogue.data?.find((r) => r.id === previewId);

  const generate = async (report: ReportDefinition, format: ExportFormat) => {
    setGeneratingId(report.id);
    try {
      await generatedReportService.generate(report.id, format);
      await qc.invalidateQueries({ queryKey: ["reports", "generated"] });
      toast.success(`${report.name} queued as ${format.toUpperCase()}`, {
        description: "Track progress in the Generated History tab.",
      });
      setPreviewId(undefined);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate report");
    } finally {
      setGeneratingId(undefined);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search report definitions…"
            aria-label="Search report definitions"
            className="h-9 pl-8"
          />
        </div>
        <Select value={module} onValueChange={setModule}>
          <SelectTrigger className="h-9 w-[150px] text-xs" aria-label="Filter by module">
            <SelectValue placeholder="Module" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All modules</SelectItem>
            {reportModules.map((m) => (
              <SelectItem key={m} value={m}>
                {moduleLabels[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={audience} onValueChange={setAudience}>
          <SelectTrigger className="h-9 w-[150px] text-xs" aria-label="Filter by audience">
            <SelectValue placeholder="Audience" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All audiences</SelectItem>
            {reportAudiences.map((a) => (
              <SelectItem key={a} value={a}>
                {titleCase(a)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <PageState
        isLoading={catalogue.isPending}
        isError={catalogue.isError}
        error={catalogue.error}
        onRetry={() => catalogue.refetch()}
        isEmpty={filtered.length === 0}
        permission={Permission.ReportRead}
        emptyTitle="No report definitions match these filters"
        emptyDescription="Adjust the module, audience or search terms to find a report."
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((report) => (
            <div key={report.id} className="panel flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
                  <FileBarChart className="size-4" />
                </div>
                <ToneBadge tone="muted">{moduleLabels[report.module]}</ToneBadge>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{report.name}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{report.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-[10px]">
                  {titleCase(report.audience)}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {titleCase(report.type)}
                </Badge>
                {report.formats.map((f) => (
                  <Badge key={f} variant="outline" className="text-[10px] uppercase">
                    {f}
                  </Badge>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {report.lastGeneratedAt
                  ? `Last generated ${new Date(report.lastGeneratedAt).toLocaleDateString()}`
                  : "Never generated"}
              </p>
              <div className="mt-auto flex items-center gap-2 border-t border-border pt-3">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setPreviewId(report.id)}>
                  Preview
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={generatingId === report.id}
                  onClick={() => generate(report, report.formats[0])}
                >
                  {generatingId === report.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileDown className="size-3.5" />
                  )}
                  Generate
                </Button>
              </div>
            </div>
          ))}
        </div>
      </PageState>

      <PreviewDrawer
        report={previewReport}
        open={Boolean(previewId)}
        onOpenChange={(open) => !open && setPreviewId(undefined)}
        onGenerate={generate}
      />
    </div>
  );
}
