import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, FileText, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { EmptyState, ErrorState, SkeletonLoader, ConfirmationDialog } from "@/shared/components";
import { reportsQuery } from "../queries";
import { reportService } from "@/services/automation";
import type { AutomationReport, ExportFormat } from "@/services/automation/types";
import { downloadBlob, formatBytes, formatDateTime, titleCase } from "../lib/format";

const TYPES: AutomationReport["type"][] = ["executive", "execution", "trend", "regression", "performance"];
const PAGE_SIZE = 6;

export function ReportsPage() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(reportsQuery());
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [sortBy, setSortBy] = useState<"generatedAt" | "name" | "sizeKb">("generatedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AutomationReport | null>(null);
  const [pendingScope, setPendingScope] = useState("All projects · 30 days");
  const [pendingType, setPendingType] = useState<AutomationReport["type"]>("execution");
  const [pendingFormat, setPendingFormat] = useState<ExportFormat | "json">("pdf");
  const [generating, setGenerating] = useState(false);

  const items = data ?? [];

  const filtered = useMemo(() => {
    let out = items;
    const q = search.trim().toLowerCase();
    if (q) out = out.filter((r) => `${r.name} ${r.description} ${r.scope}`.toLowerCase().includes(q));
    if (type !== "all") out = out.filter((r) => r.type === type);
    const dir = sortDir === "asc" ? 1 : -1;
    return [...out].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name) * dir;
      if (sortBy === "sizeKb") return (a.sizeKb - b.sizeKb) * dir;
      return a.generatedAt.localeCompare(b.generatedAt) * dir;
    });
  }, [items, search, type, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSort = (key: typeof sortBy) => {
    if (sortBy === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(key);
      setSortDir("desc");
    }
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const report = await reportService.generate(pendingType, pendingScope);
      qc.setQueryData(reportsQuery().queryKey, (prev: AutomationReport[] | undefined) => [report, ...(prev ?? [])]);
      if (pendingFormat === "json") {
        toast.info("JSON export is not yet available; report generated as PDF instead");
        const blob = await reportService.export(report.id, "pdf");
        downloadBlob(blob, `${report.name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
      } else {
        const blob = await reportService.export(report.id, pendingFormat);
        downloadBlob(blob, `${report.name.replace(/\s+/g, "-").toLowerCase()}.${pendingFormat}`);
      }
      toast.success("Report generated");
      setDialogOpen(false);
    } catch {
      toast.error("Report generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const toggleSchedule = (report: AutomationReport) => {
    qc.setQueryData(reportsQuery().queryKey, (prev: AutomationReport[] | undefined) =>
      prev?.map((r) => (r.id === report.id ? { ...r, scheduled: !r.scheduled } : r)),
    );
    // TODO: persist via PATCH /automation/reports/{id} once the ASP.NET Core endpoint exists.
    toast.success(report.scheduled ? "Schedule disabled" : "Report scheduled for recurring delivery");
  };

  const remove = () => {
    if (!deleteTarget) return;
    qc.setQueryData(reportsQuery().queryKey, (prev: AutomationReport[] | undefined) =>
      prev?.filter((r) => r.id !== deleteTarget.id),
    );
    toast.success("Report deleted");
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Automation Reports"
        description="Execution reports, trends and exportable summaries."
        actions={
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="size-3.5" /> Generate report
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search reports…"
          className="h-9 w-64 text-xs"
          aria-label="Search reports"
        />
        <Select
          value={type}
          onValueChange={(v) => {
            setType(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-[160px] text-xs" aria-label="Filter by type">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {titleCase(t)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isPending ? (
        <SkeletonLoader rows={5} columns={5} />
      ) : isError ? (
        <ErrorState description="Reports could not be loaded." onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-5" />}
          title="No reports yet"
          description="Generate your first execution, trend or executive report."
          action={
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="size-3.5" /> Generate report
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="cursor-pointer px-3 py-2" onClick={() => toggleSort("name")}>
                  Report
                </th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Scope</th>
                <th className="cursor-pointer px-3 py-2" onClick={() => toggleSort("generatedAt")}>
                  Generated
                </th>
                <th className="cursor-pointer px-3 py-2 text-right" onClick={() => toggleSort("sizeKb")}>
                  Size
                </th>
                <th className="px-3 py-2">Schedule</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="outline" className="capitalize">
                      {r.type}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{r.scope}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{formatDateTime(r.generatedAt)}</td>
                  <td className="px-3 py-2 text-right font-mono text-xs">{formatBytes(r.sizeKb * 1024)}</td>
                  <td className="px-3 py-2">
                    <Switch
                      checked={r.scheduled}
                      onCheckedChange={() => toggleSchedule(r)}
                      aria-label={`Toggle schedule for ${r.name}`}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="icon"
                        variant="outline"
                        className="size-7"
                        aria-label={`Download ${r.name}`}
                        onClick={async () => {
                          const blob = await reportService.export(r.id, r.formats[0]);
                          downloadBlob(blob, `${r.name.replace(/\s+/g, "-").toLowerCase()}.${r.formats[0]}`);
                          toast.success("Report downloaded");
                        }}
                      >
                        <Download className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        className="size-7 text-critical"
                        aria-label={`Delete ${r.name}`}
                        onClick={() => setDeleteTarget(r)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs text-muted-foreground">
            <span>
              Page {page} of {totalPages} · {filtered.length} reports
            </span>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate report</DialogTitle>
            <DialogDescription>Choose a report type, scope and export format.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="report-type">Type</Label>
              <Select value={pendingType} onValueChange={(v) => setPendingType(v as AutomationReport["type"])}>
                <SelectTrigger id="report-type" className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {titleCase(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-scope">Scope</Label>
              <Input id="report-scope" value={pendingScope} onChange={(e) => setPendingScope(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-format">Format</Label>
              <Select value={pendingFormat} onValueChange={(v) => setPendingFormat(v as ExportFormat | "json")}>
                <SelectTrigger id="report-format" className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON (coming soon)</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={generate} disabled={generating} aria-busy={generating}>
              {generating ? "Generating…" : "Generate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete report"
        description={deleteTarget ? `"${deleteTarget.name}" will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={remove}
      />
    </div>
  );
}
