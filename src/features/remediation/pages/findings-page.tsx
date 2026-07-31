import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bookmark, BookmarkCheck, Download, Plus, Search, Stethoscope, Trash2, Wrench, X } from "lucide-react";
import {
  DataGrid,
  Drawer,
  FilterBar,
  PromptDialog,
  PropertyPanel,
  SeverityBadge,
  StatusBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatDateTime, relativeTime, titleCase } from "@/shared/utils/format";
import { downloadBlob, exportFileName } from "@/shared/utils/file";
import { IssueStatus, ExportFormat } from "@/shared/enums";
import type { FindingFacets, RemediationFinding } from "@/services/remediation/types";
import { findingExplorerService } from "@/services/remediation";
import {
  remediationFacetsQuery,
  remediationFindingsQuery,
  remediationTimelineQuery,
  remediationViewsQuery,
} from "../queries";
import { useSelectedFinding } from "../use-selected-finding";

const statusOptions = Object.values(IssueStatus).map((v) => ({ label: titleCase(v), value: v }));

export function FindingsPage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { select } = useSelectedFinding();
  const [open, setOpen] = useState<RemediationFinding | null>(null);
  const [saveViewOpen, setSaveViewOpen] = useState(false);
  const [viewName, setViewName] = useState("");

  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: {
      module: "all",
      severity: "all",
      status: "all",
      category: "all",
      project: "all",
      owner: "all",
    },
    defaultSortBy: "detectedAt",
    defaultSortDir: "desc",
    pageSize: 20,
  });

  const query = useQuery(remediationFindingsQuery(params));
  const facets = useQuery(remediationFacetsQuery());
  const views = useQuery(remediationViewsQuery());
  const timeline = useQuery(remediationTimelineQuery(open?.id));
  const queryKey = ["remediation", "findings", params];

  const patchRows = (updated: RemediationFinding[]) => {
    client.setQueryData<typeof query.data>(queryKey, (prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((row) => updated.find((u) => u.id === row.id) ?? row),
          }
        : prev,
    );
    if (open && updated.some((u) => u.id === open.id)) {
      setOpen(updated.find((u) => u.id === open.id) ?? open);
    }
  };

  const [selected, setSelected] = useState<string[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);

  const bulkUpdateStatus = (status: string) => {
    findingExplorerService
      .updateStatus(selected, status as RemediationFinding["status"])
      .then((updated) => {
        patchRows(updated);
        toast.success(`${updated.length} finding(s) moved to ${titleCase(status)}.`);
        setSelected([]);
      })
      .catch(() => toast.error("Could not update finding status."));
  };

  const bulkAssign = (owner: string) => {
    findingExplorerService
      .assign(selected, owner)
      .then((updated) => {
        patchRows(updated);
        toast.success(`${updated.length} finding(s) assigned to ${owner}.`);
        setSelected([]);
      })
      .catch(() => toast.error("Could not assign findings."));
  };

  const toggleFavorite = (row: RemediationFinding) => {
    findingExplorerService
      .toggleFavorite(row.id)
      .then((updated) => patchRows([updated]))
      .catch(() => toast.error("Could not update favorite."));
  };

  const runExport = async (format: ExportFormat) => {
    try {
      const blob = await findingExplorerService.export(params, format);
      downloadBlob(blob, exportFileName("remediation-findings", format));
      toast.success("Export downloaded.");
    } catch {
      toast.error("Export failed.");
    }
  };

  const applyView = (viewParams: typeof params) => {
    filters.setFilters({ ...filters.filters, ...((viewParams.filters ?? {}) as Record<string, never>) });
    if (viewParams.sortBy) sorting.setSortBy(viewParams.sortBy);
    if (viewParams.sortDir) sorting.setSortDir(viewParams.sortDir);
    search.setTerm(viewParams.search ?? "");
    pagination.setPage(1);
  };

  const saveView = () => {
    if (!viewName.trim()) return;
    findingExplorerService
      .saveView({ name: viewName.trim(), params, shared: false, createdBy: "you@company.com" })
      .then(() => {
        void client.invalidateQueries({ queryKey: ["remediation", "views"] });
        toast.success(`Saved view "${viewName.trim()}".`);
        setSaveViewOpen(false);
        setViewName("");
      })
      .catch(() => toast.error("Could not save the view."));
  };

  const deleteView = (id: string) => {
    findingExplorerService
      .removeView(id)
      .then(() => {
        void client.invalidateQueries({ queryKey: ["remediation", "views"] });
        toast.success("View deleted.");
      })
      .catch(() => toast.error("Could not delete the view."));
  };

  const analyze = (row: RemediationFinding, target: "root-cause" | "fix") => {
    select(row.id);
    void navigate({ to: `/remediation/${target}` });
  };

  const columns = useMemo<DataGridColumn<RemediationFinding>[]>(
    () => [
      {
        id: "favorite",
        header: "",
        width: "36px",
        cell: (row) => (
          <button
            aria-label={row.favorite ? "Unfavorite" : "Favorite"}
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(row);
            }}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            {row.favorite ? <BookmarkCheck className="size-4 text-primary" /> : <Bookmark className="size-4" />}
          </button>
        ),
      },
      {
        id: "title",
        header: "Finding",
        sortKey: "title",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.file}:{row.line}
            </p>
          </div>
        ),
      },
      { id: "module", header: "Module", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{titleCase(row.module)}</ToneBadge> },
      { id: "severity", header: "Severity", sortKey: "severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "status", header: "Status", hideBelow: "lg", cell: (row) => <StatusBadge kind="issue" status={row.status} /> },
      { id: "owner", header: "Owner", hideBelow: "lg", cell: (row) => <span className="text-xs">{row.owner ?? "Unassigned"}</span> },
      {
        id: "age",
        header: "Age",
        align: "right",
        sortKey: "ageDays",
        hideBelow: "xl",
        cell: (row) => <span className="font-mono text-xs text-muted-foreground">{row.ageDays}d</span>,
      },
    ],
    [],
  );

  const facetOptions = (key: keyof FindingFacets) =>
    ((facets.data?.[key] ?? []) as { value: string; count: number }[]).map((f) => ({
      label: `${titleCase(String(f.value))} (${f.count})`,
      value: String(f.value),
    }));

  return (
    <ManagementLayout
      title="Unified Findings"
      description="Every AI-detected finding across security, SEO, performance, accessibility, business and code quality."
      actions={
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="size-3.5" /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void runExport(ExportFormat.Csv)}>Export as CSV</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void runExport(ExportFormat.Json)}>Export as JSON</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void runExport(ExportFormat.Xlsx)}>Export as Excel</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" onClick={() => setSaveViewOpen(true)}>
            <Plus className="size-3.5" /> Save view
          </Button>
        </div>
      }
    >
      {views.data && views.data.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Saved views:</span>
          {views.data.map((v) => (
            <span
              key={v.id}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs"
            >
              <button onClick={() => applyView(v.params)} className="hover:text-primary">
                {v.name}
              </button>
              <button aria-label={`Delete ${v.name}`} onClick={() => deleteView(v.id)} className="text-muted-foreground hover:text-critical">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No findings match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search findings, files, tags…"
        toolbar={
          <FilterBar
            items={[
              { id: "module", label: "Module", value: String(filters.filters.module), options: facetOptions("modules"), onChange: (v) => filters.setFilter("module", v) },
              { id: "severity", label: "Severity", value: String(filters.filters.severity), options: facetOptions("severities"), onChange: (v) => filters.setFilter("severity", v) },
              { id: "status", label: "Status", value: String(filters.filters.status), options: facetOptions("statuses"), onChange: (v) => filters.setFilter("status", v) },
              { id: "category", label: "Category", value: String(filters.filters.category), options: facetOptions("categories"), onChange: (v) => filters.setFilter("category", v) },
              { id: "project", label: "Project", value: String(filters.filters.project), options: facetOptions("projects"), onChange: (v) => filters.setFilter("project", v) },
              { id: "owner", label: "Owner", value: String(filters.filters.owner), options: facetOptions("owners"), onChange: (v) => filters.setFilter("owner", v) },
            ]}
            onReset={filters.reset}
          />
        }
        sortBy={sorting.sortBy}
        sortDir={sorting.sortDir}
        onSortChange={sorting.toggle}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={() => (
          <>
            <Select onValueChange={bulkUpdateStatus}>
              <SelectTrigger className="h-7 w-[150px] text-xs">
                <SelectValue placeholder="Set status…" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setAssignOpen(true)}>
              Assign owner
            </Button>
          </>
        )}
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={query.data?.total ?? 0}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
        onRowClick={setOpen}
      />

      <Drawer
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.title ?? ""}
        description={open ? `${open.file}:${open.line}` : undefined}
        width={480}
        footer={
          open && (
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => analyze(open, "root-cause")}>
                <Stethoscope className="size-3.5" /> Analyze root cause
              </Button>
              <Button className="flex-1" onClick={() => analyze(open, "fix")}>
                <Wrench className="size-3.5" /> Fix it for me
              </Button>
            </div>
          )
        }
      >
        {open && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">{open.description}</p>
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Severity", value: <SeverityBadge severity={open.severity} /> },
                { label: "Status", value: <StatusBadge kind="issue" status={open.status} /> },
                { label: "Module", value: titleCase(open.module) },
                { label: "Owner", value: open.owner ?? "Unassigned" },
                { label: "Confidence", value: `${Math.round(open.confidence * 100)}%` },
                { label: "Detected", value: formatDateTime(open.detectedAt) },
              ]}
            />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Timeline</h3>
              <ul className="space-y-2">
                {timeline.data?.map((e) => (
                  <li key={e.id} className="flex items-start gap-2 text-xs">
                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0">
                      <p className="text-foreground">{e.summary}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {e.actor} · {relativeTime(e.at)}
                      </p>
                    </div>
                  </li>
                ))}
                {timeline.isLoading && <p className="text-xs text-muted-foreground">Loading timeline…</p>}
                {!timeline.isLoading && !timeline.data?.length && (
                  <p className="text-xs text-muted-foreground">No timeline events yet.</p>
                )}
              </ul>
            </div>
          </div>
        )}
      </Drawer>

      <Dialog open={saveViewOpen} onOpenChange={setSaveViewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save current filters as a view</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="view-name">View name</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="view-name"
                value={viewName}
                onChange={(e) => setViewName(e.target.value)}
                placeholder="e.g. My critical findings"
                className="pl-8"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveViewOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveView} disabled={!viewName.trim()}>
              Save view
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <PromptDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        title="Assign findings"
        description={`${selected.length} finding(s) will be assigned to the owner you enter.`}
        label="Owner"
        placeholder="e.g. omar.fathy@northwind.io"
        confirmLabel="Assign"
        onSubmit={(v) => bulkAssign(v)}
      />
    </ManagementLayout>
  );
}
