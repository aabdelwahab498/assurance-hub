import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Eye, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DataGrid } from "../components/data-grid";
import type { DataGridColumn } from "../components/data-grid";
import { JsonViewer, TerminalViewer } from "../components/viewers";
import { artifactsQuery } from "../queries";
import { artifactService } from "@/services/automation";
import type { Artifact, ArtifactKind } from "@/services/automation/types";
import { downloadBlob, formatBytes, formatDateTime, titleCase } from "../lib/format";

const PAGE_SIZE = 12;

function retentionLabel(retainedUntil: string) {
  const diffMs = new Date(retainedUntil).getTime() - Date.now();
  if (diffMs <= 0) return { label: "Expired", tone: "text-critical" };
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 3) return { label: `${days}d left`, tone: "text-medium" };
  return { label: `${days}d left`, tone: "text-muted-foreground" };
}

export function ArtifactsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [runId, setRunId] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Artifact | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);

  const params = {
    search,
    page,
    pageSize: PAGE_SIZE,
    sortBy,
    sortDir,
    filters: { kind, runId },
  };
  const { data, isPending, isError, refetch } = useQuery(artifactsQuery(params));

  const runOptions = useMemo(
    () => [...new Set((data?.items ?? []).map((a) => a.runId))],
    [data],
  );

  const toggleSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const invalidate = () => {
    setSelected([]);
    qc.invalidateQueries({ queryKey: ["automation", "artifacts"] });
  };

  const doDelete = async (ids: string[]) => {
    await artifactService.remove(ids);
    toast.success(`${ids.length} artifact${ids.length > 1 ? "s" : ""} deleted`);
    invalidate();
    setPendingDelete(null);
  };

  const doDownload = async (artifact: Artifact) => {
    const blob = await artifactService.download(artifact.id);
    downloadBlob(blob, artifact.name);
    toast.success(`${artifact.name} downloaded`);
  };

  const exportCsv = () => {
    const rows = (data?.items ?? []).map((a) => ({
      name: a.name,
      kind: a.kind,
      run: a.runNumber,
      sizeBytes: a.sizeBytes,
      createdAt: a.createdAt,
      retainedUntil: a.retainedUntil,
    }));
    const header = Object.keys(rows[0] ?? { name: "", kind: "", run: "", sizeBytes: "", createdAt: "", retainedUntil: "" });
    const body = rows.map((r) => header.map((h) => `"${String((r as Record<string, unknown>)[h] ?? "")}"`).join(",")).join("\n");
    downloadBlob(new Blob([`${header.join(",")}\n${body}`], { type: "text/csv" }), "artifacts.csv");
    toast.success("Artifacts exported as CSV");
  };

  const columns: DataGridColumn<Artifact>[] = [
    {
      id: "name",
      header: "Artifact",
      sortKey: "name",
      cell: (a) => (
        <div className="min-w-0">
          <button
            className="truncate text-sm font-medium text-foreground hover:text-primary"
            onClick={() => setPreview(a)}
          >
            {a.name}
          </button>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            Run #{a.runNumber} {a.caseKey ? `· ${a.caseKey}` : ""}
          </p>
        </div>
      ),
    },
    {
      id: "kind",
      header: "Kind",
      sortKey: "kind",
      cell: (a) => (
        <Badge variant="outline" className="capitalize">
          {a.kind.replace("-", " ")}
        </Badge>
      ),
    },
    {
      id: "size",
      header: "Size",
      sortKey: "sizeBytes",
      align: "right",
      hideBelow: "md",
      cell: (a) => <span className="font-mono text-xs text-muted-foreground">{formatBytes(a.sizeBytes)}</span>,
    },
    {
      id: "created",
      header: "Created",
      sortKey: "createdAt",
      align: "right",
      hideBelow: "lg",
      cell: (a) => <span className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span>,
    },
    {
      id: "retention",
      header: "Retention",
      sortKey: "retainedUntil",
      align: "right",
      cell: (a) => {
        const r = retentionLabel(a.retainedUntil);
        return <span className={`font-mono text-xs ${r.tone}`}>{r.label}</span>;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Artifacts"
        description="Screenshots, videos, traces, HAR files and reports produced by every run."
      />

      <DataGrid
        columns={columns}
        rows={data?.items}
        rowKey={(a) => a.id}
        isLoading={isPending}
        isError={isError}
        onRetry={() => refetch()}
        emptyTitle="No artifacts found"
        emptyDescription="Adjust the filters or run a suite to generate new artifacts."
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search artifacts, case keys…"
        toolbar={
          <>
            <Select
              value={kind}
              onValueChange={(v) => {
                setKind(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[150px] text-xs">
                <SelectValue placeholder="Kind" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All kinds</SelectItem>
                {(["screenshot", "video", "console-log", "network-log", "har", "download", "upload"] as ArtifactKind[]).map(
                  (k) => (
                    <SelectItem key={k} value={k}>
                      {titleCase(k)}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
            <Select
              value={runId}
              onValueChange={(v) => {
                setRunId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[150px] text-xs">
                <SelectValue placeholder="Run" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All runs</SelectItem>
                {runOptions.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={toggleSort}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs text-critical"
            onClick={() => setPendingDelete(ids)}
          >
            <Trash2 className="size-3" /> Delete selected
          </Button>
        )}
        page={page}
        pageSize={PAGE_SIZE}
        total={data?.total ?? 0}
        onPageChange={setPage}
        onExportCsv={exportCsv}
        rowActions={(a) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" className="size-7" aria-label={`Preview ${a.name}`} onClick={() => setPreview(a)}>
              <Eye className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7" aria-label={`Download ${a.name}`} onClick={() => doDownload(a)}>
              <Download className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-critical"
              aria-label={`Delete ${a.name}`}
              onClick={() => setPendingDelete([a.id])}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      />

      <Sheet open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <SheetContent className="w-full max-w-2xl overflow-y-auto sm:max-w-2xl">
          {preview && (
            <>
              <SheetHeader>
                <SheetTitle>{preview.name}</SheetTitle>
                <SheetDescription>
                  Run #{preview.runNumber} · {formatBytes(preview.sizeBytes)} · {formatDateTime(preview.createdAt)}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-4">
                {preview.kind === "screenshot" ? (
                  <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
                    <img src={preview.url} alt={preview.name} className="w-full object-contain" onError={(e) => (e.currentTarget.style.display = "none")} />
                  </div>
                ) : preview.kind === "video" ? (
                  <video src={preview.url} controls className="w-full rounded-lg border border-border bg-black" />
                ) : preview.kind === "har" ? (
                  <JsonViewer name="har" data={{ log: { entries: [], version: "1.2" }, note: "HAR payload preview" }} />
                ) : (
                  <TerminalViewer
                    logs={[
                      {
                        id: preview.id,
                        timestamp: preview.createdAt,
                        level: "info",
                        source: preview.kind,
                        message: `Artifact ${preview.name} generated by run #${preview.runNumber}.`,
                      },
                    ]}
                  />
                )}
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => doDownload(preview)}>
                    <Download className="size-3.5" /> Download
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-critical"
                    onClick={() => setPendingDelete([preview.id])}
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {pendingDelete?.length ?? 0} artifact{(pendingDelete?.length ?? 0) > 1 ? "s" : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-critical text-critical-foreground hover:bg-critical/90"
              onClick={() => pendingDelete && doDelete(pendingDelete)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
