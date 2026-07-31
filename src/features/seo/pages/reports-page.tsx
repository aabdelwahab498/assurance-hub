import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Download, FileDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ManagementLayout } from "@/shared/layouts";
import {
  ActionButton,
  ConfirmationDialog,
  DataGrid,
  FilterBar,
  FormShell,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { formatBytes, formatDate } from "@/shared/utils/format";
import { ExportFormat } from "@/shared/enums";
import { seoReportService } from "@/services/seo";
import type { ReportRequest, SeoReport, SeoReportKind } from "@/services/seo/types";
import { seoAuditsQuery, seoReportsQuery } from "../queries";

const kinds: SeoReportKind[] = ["executive", "technical", "seo", "performance", "accessibility", "content"];
const formats: ExportFormat[] = [ExportFormat.Pdf, ExportFormat.Xlsx, ExportFormat.Csv];
const allSections = ["Scores", "Findings", "Recommendations", "Trends", "Page inventory", "Accessibility matrix"];

const requestSchema = z.object({
  kind: z.enum(["executive", "technical", "seo", "performance", "accessibility", "content"]),
  format: z.enum(["pdf", "xlsx", "csv"]),
  auditId: z.string().min(1, "Select an audit"),
  sections: z.array(z.string()).min(1, "Select at least one section"),
});
type RequestForm = z.infer<typeof requestSchema>;

const statusTone: Record<SeoReport["status"], "success" | "info" | "medium" | "critical"> = {
  queued: "medium",
  generating: "info",
  ready: "success",
  failed: "critical",
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [format, setFormat] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SeoReport | undefined>();

  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const params = {
    page,
    pageSize: 10,
    search,
    filters: {
      ...(kind !== "all" ? { kind } : {}),
      ...(format !== "all" ? { format } : {}),
      ...(status !== "all" ? { status } : {}),
    },
  };
  const reports = useQuery(seoReportsQuery(params));
  const audits = useQuery(seoAuditsQuery({ page: 1, pageSize: 100 }));

  const columns: DataGridColumn<SeoReport>[] = [
    { id: "name", header: "Report", cell: (row) => <span className="truncate text-sm font-medium">{row.name}</span> },
    { id: "kind", header: "Kind", cell: (row) => <span className="text-xs capitalize">{row.kind}</span> },
    { id: "format", header: "Format", hideBelow: "sm", cell: (row) => <Badge variant="outline" className="text-[10px] uppercase">{row.format}</Badge> },
    { id: "status", header: "Status", cell: (row) => <ToneBadge tone={statusTone[row.status]} className="capitalize">{row.status}</ToneBadge> },
    { id: "size", header: "Size", align: "right", hideBelow: "md", cell: (row) => <span className="font-mono text-xs">{formatBytes(row.sizeBytes)}</span> },
    { id: "generatedAt", header: "Generated", align: "right", hideBelow: "lg", cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{formatDate(row.generatedAt)}</span> },
  ];

  const rowActions = (row: SeoReport) => (
    <div className="flex items-center gap-1">
      <ActionButton
        size="sm"
        variant="ghost"
        className="h-7 px-2"
        disabled={row.status !== "ready"}
        onAction={async () => {
          const blob = await seoReportService.download(row.id);
          downloadBlob(blob, `${row.name}.${row.format}`);
        }}
        successMessage="Download started"
      >
        <Download className="size-3.5" />
      </ActionButton>
      <Button size="sm" variant="ghost" className="h-7 px-2 text-critical" onClick={() => setDeleteTarget(row)}>
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );

  return (
    <ManagementLayout
      title="SEO Reports"
      description="Generate and distribute executive, technical and compliance-ready reporting packs."
      actions={
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-3.5" /> Generate report
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Generate report</DialogTitle>
            </DialogHeader>
            <FormShell<RequestForm>
              schema={requestSchema}
              defaultValues={{ kind: "executive", format: "pdf", auditId: "", sections: ["Scores", "Findings"] }}
              submitLabel="Generate"
              successMessage="Report generated"
              guardUnsavedChanges={false}
              onCancel={() => setCreateOpen(false)}
              onSubmit={async (values) => {
                const req: ReportRequest = {
                  kind: values.kind,
                  auditId: values.auditId,
                  format: values.format,
                  sections: values.sections,
                };
                await seoReportService.generate(req);
                invalidate();
                setCreateOpen(false);
              }}
            >
              {(form) => {
                const sections = form.watch("sections") ?? [];
                const toggleSection = (s: string) =>
                  form.setValue("sections", sections.includes(s) ? sections.filter((x) => x !== s) : [...sections, s], { shouldDirty: true });
                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Kind</Label>
                        <Select value={form.watch("kind")} onValueChange={(v) => form.setValue("kind", v as SeoReportKind, { shouldDirty: true })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {kinds.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Format</Label>
                        <Select value={form.watch("format")} onValueChange={(v) => form.setValue("format", v as "csv" | "pdf" | "xlsx", { shouldDirty: true })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {formats.map((f) => <SelectItem key={f} value={f}>{f.toUpperCase()}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Audit</Label>
                      <Select value={form.watch("auditId")} onValueChange={(v) => form.setValue("auditId", v, { shouldDirty: true })}>
                        <SelectTrigger><SelectValue placeholder="Select audit" /></SelectTrigger>
                        <SelectContent>
                          {(audits.data?.items ?? []).map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Sections</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {allSections.map((s) => (
                          <Badge
                            key={s}
                            variant={sections.includes(s) ? "default" : "outline"}
                            className="cursor-pointer select-none text-[11px]"
                            onClick={() => toggleSection(s)}
                          >
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }}
            </FormShell>
          </DialogContent>
        </Dialog>
      }
      toolbar={
        <FilterBar
          items={[
            { id: "kind", label: "Kind", value: kind, onChange: (v) => { setKind(v); setPage(1); }, options: kinds.map((k) => ({ label: k, value: k })) },
            { id: "format", label: "Format", value: format, onChange: (v) => { setFormat(v); setPage(1); }, options: formats.map((f) => ({ label: f.toUpperCase(), value: f })) },
            {
              id: "status", label: "Status", value: status, onChange: (v) => { setStatus(v); setPage(1); },
              options: [
                { label: "Queued", value: "queued" },
                { label: "Generating", value: "generating" },
                { label: "Ready", value: "ready" },
                { label: "Failed", value: "failed" },
              ],
            },
          ]}
          onReset={() => { setKind("all"); setFormat("all"); setStatus("all"); setPage(1); }}
        />
      }
    >
      <DataGrid
        columns={columns}
        rows={reports.data?.items}
        rowKey={(row) => row.id}
        isLoading={reports.isLoading}
        isError={reports.isError}
        onRetry={() => reports.refetch()}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search reports…"
        page={page}
        pageSize={10}
        total={reports.data?.total ?? 0}
        onPageChange={setPage}
        rowActions={rowActions}
        emptyTitle="No reports yet"
        emptyDescription="Generate a report from an audit to get started."
        emptyAction={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <FileDown className="size-3.5" /> Generate report
          </Button>
        }
      />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(undefined)}
        title="Delete report"
        description={`This permanently removes "${deleteTarget?.name}".`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleteTarget) return;
          await seoReportService.remove(deleteTarget.id);
          toast.success("Report deleted");
          invalidate();
          setDeleteTarget(undefined);
        }}
      />
    </ManagementLayout>
  );
}
