import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Archive, Copy, Download, MoreHorizontal, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataGrid } from "../components/data-grid";
import type { DataGridColumn } from "../components/data-grid";
import { PriorityPill, RunnerPill } from "../components/pills";
import { suitesQuery } from "../queries";
import { testSuiteService } from "@/services/automation";
import type { TestSuite } from "@/services/automation/types";
import { downloadBlob, formatSeconds, relativeTime, titleCase } from "../lib/format";

const PAGE_SIZE = 8;

export function TestSuitesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [runner, setRunner] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const params = {
    search,
    page,
    pageSize: PAGE_SIZE,
    sortBy,
    sortDir,
    filters: { status, priority, runner },
  };
  const { data, isPending, isError, refetch } = useQuery(suitesQuery(params));

  const reset = () => {
    setSelected([]);
    qc.invalidateQueries({ queryKey: ["automation", "suites"] });
  };

  const toggleSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const columns: DataGridColumn<TestSuite>[] = [
    {
      id: "name",
      header: "Suite",
      sortKey: "name",
      cell: (s) => (
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/automation/cases"
              search={{ suiteId: s.id }}
              className="truncate text-sm font-medium text-foreground hover:text-primary"
            >
              {s.name}
            </Link>
            <span className="shrink-0 rounded border border-border px-1 font-mono text-[10px] text-muted-foreground">
              {s.key}
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 max-w-[420px] text-xs text-muted-foreground">
            {s.description}
          </p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      sortKey: "status",
      cell: (s) => (
        <Badge variant={s.status === "active" ? "secondary" : "outline"} className="capitalize">
          {s.status}
        </Badge>
      ),
    },
    { id: "priority", header: "Priority", sortKey: "priority", cell: (s) => <PriorityPill priority={s.priority} /> },
    {
      id: "owner",
      header: "Owner",
      sortKey: "owner",
      hideBelow: "lg",
      cell: (s) => <span className="whitespace-nowrap text-sm text-muted-foreground">{s.owner}</span>,
    },
    { id: "runner", header: "Runner", sortKey: "runner", hideBelow: "xl", cell: (s) => <RunnerPill runner={s.runner} /> },
    {
      id: "tags",
      header: "Tags",
      hideBelow: "xl",
      cell: (s) => (
        <div className="flex flex-wrap gap-1">
          {s.tags.map((t) => (
            <span key={t} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {t}
            </span>
          ))}
        </div>
      ),
    },
    {
      id: "executions",
      header: "Runs",
      sortKey: "executionCount",
      align: "right",
      hideBelow: "md",
      cell: (s) => <span className="font-mono text-xs tabular-nums">{s.executionCount}</span>,
    },
    {
      id: "successRate",
      header: "Success",
      sortKey: "successRate",
      cell: (s) => (
        <div className="flex min-w-[110px] items-center gap-2">
          <Progress value={s.successRate} className="h-1.5 w-16" />
          <span className="font-mono text-xs tabular-nums">{s.successRate}%</span>
        </div>
      ),
    },
    {
      id: "duration",
      header: "Avg duration",
      sortKey: "averageDurationSeconds",
      align: "right",
      hideBelow: "lg",
      cell: (s) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {formatSeconds(s.averageDurationSeconds)}
        </span>
      ),
    },
    {
      id: "updated",
      header: "Updated",
      sortKey: "updatedAt",
      align: "right",
      hideBelow: "xl",
      cell: (s) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">{relativeTime(s.updatedAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test Suites"
        description="Group cases into executable suites with owners, runners and stability targets."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                downloadBlob(await testSuiteService.export(params), "test-suites.csv");
                toast.success("Suites exported as CSV");
              }}
            >
              <Download className="size-3.5" /> Export
            </Button>
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="size-3.5" /> New suite
            </Button>
          </>
        }
      />

      <DataGrid
        columns={columns}
        rows={data?.items}
        rowKey={(s) => s.id}
        isLoading={isPending}
        isError={isError}
        onRetry={() => refetch()}
        emptyTitle="No suites match these filters"
        emptyDescription="Clear the filters or create a new suite to start authoring cases."
        emptyAction={
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="size-3.5" /> New suite
          </Button>
        }
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search suites, owners, tags…"
        toolbar={
          <>
            {[
              { value: status, set: setStatus, label: "Status", options: ["active", "draft", "archived", "deprecated"] },
              { value: priority, set: setPriority, label: "Priority", options: ["critical", "high", "medium", "low"] },
              { value: runner, set: setRunner, label: "Runner", options: ["playwright", "selenium", "cypress", "appium", "k6", "postman"] },
            ].map((f) => (
              <Select
                key={f.label}
                value={f.value}
                onValueChange={(v) => {
                  f.set(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-[142px] text-xs">
                  <SelectValue placeholder={f.label} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All {f.label.toLowerCase()}</SelectItem>
                  {f.options.map((o) => (
                    <SelectItem key={o} value={o}>
                      {titleCase(o)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
          </>
        }
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={toggleSort}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                toast.success(`${ids.length} suites queued for execution`);
                setSelected([]);
              }}
            >
              <Play className="size-3" /> Run
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={async () => {
                await testSuiteService.archive(ids);
                toast.success(`${ids.length} suites archived`);
                reset();
              }}
            >
              <Archive className="size-3" /> Archive
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs text-critical"
              onClick={async () => {
                await testSuiteService.remove(ids);
                toast.success(`${ids.length} suites deleted`);
                reset();
              }}
            >
              <Trash2 className="size-3" /> Delete
            </Button>
          </>
        )}
        page={page}
        pageSize={PAGE_SIZE}
        total={data?.total ?? 0}
        onPageChange={setPage}
        rowActions={(s) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7" aria-label="Suite actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => toast.info(`Running ${s.name}`)}>
                <Play className="size-3.5" /> Run suite
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDialogOpen(true)}>
                <Pencil className="size-3.5" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  await testSuiteService.duplicate(s.id);
                  toast.success(`${s.name} duplicated`);
                  reset();
                }}
              >
                <Copy className="size-3.5" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={async () => {
                  await testSuiteService.archive([s.id]);
                  toast.success(`${s.name} archived`);
                  reset();
                }}
              >
                <Archive className="size-3.5" /> Archive
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-critical focus:text-critical"
                onClick={async () => {
                  await testSuiteService.remove([s.id]);
                  toast.success(`${s.name} deleted`);
                  reset();
                }}
              >
                <Trash2 className="size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <SuiteDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={reset} />
    </div>
  );
}

function SuiteDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    priority: "high",
    status: "active",
    owner: "Omar Haddad",
    runner: "playwright",
    tags: "",
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("A suite name is required");
      return;
    }
    setSaving(true);
    try {
      await testSuiteService.create({
        name: form.name,
        description: form.description,
        projectId: "prj-atlas-api",
        priority: form.priority as TestSuite["priority"],
        status: form.status as TestSuite["status"],
        owner: form.owner,
        runner: form.runner as TestSuite["runner"],
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      toast.success("Test suite created");
      onOpenChange(false);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>New test suite</DialogTitle>
          <DialogDescription>
            Suites group cases for scheduled and on-demand execution.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="suite-name">Name</Label>
            <Input
              id="suite-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Checkout End-to-End"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="suite-desc">Description</Label>
            <Textarea
              id="suite-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What this suite validates and when it should run."
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["critical", "high", "medium", "low"].map((p) => (
                    <SelectItem key={p} value={p}>{titleCase(p)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Runner</Label>
              <Select value={form.runner} onValueChange={(v) => setForm({ ...form, runner: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["playwright", "selenium", "cypress", "appium", "k6", "jmeter", "postman", "newman"].map((r) => (
                    <SelectItem key={r} value={r}>{titleCase(r)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="suite-tags">Tags</Label>
            <Input
              id="suite-tags"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="e2e, payments, critical-path"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Creating…" : "Create suite"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
