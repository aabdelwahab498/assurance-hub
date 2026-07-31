import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Ban, Download, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataGrid } from "../components/data-grid";
import type { DataGridColumn } from "../components/data-grid";
import { StatePill, TriggerPill, RunnerPill } from "../components/pills";
import { runsQuery, environmentsQuery } from "../queries";
import { executionService } from "@/services/automation";
import type { TestRun } from "@/services/automation/types";
import { downloadBlob, formatDuration, relativeTime, titleCase } from "../lib/format";

const PAGE_SIZE = 10;

export function TestRunsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: environments } = useQuery(environmentsQuery());

  const [search, setSearch] = useState("");
  const [state, setState] = useState("all");
  const [trigger, setTrigger] = useState("all");
  const [runner, setRunner] = useState("all");
  const [environmentId, setEnvironmentId] = useState("all");
  const [sortBy, setSortBy] = useState("startedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const params = {
    search,
    page,
    pageSize: PAGE_SIZE,
    sortBy,
    sortDir,
    filters: { state, trigger, runner, environmentId },
  };
  const { data, isPending, isError, isFetching, refetch } = useQuery(runsQuery(params));

  const toggleSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("desc");
    }
  };

  const reset = () => {
    setSelected([]);
    qc.invalidateQueries({ queryKey: ["automation", "runs"] });
  };

  const cancelRun = async (run: TestRun) => {
    await executionService.cancel(run.id);
    toast.success(`Run #${run.number} cancelled`);
    reset();
  };

  const retryRun = async (run: TestRun) => {
    await executionService.retryFailed(run.id);
    toast.success(`Run #${run.number} queued for retry`);
    reset();
  };

  const columns: DataGridColumn<TestRun>[] = [
    {
      id: "run",
      header: "Run",
      sortKey: "number",
      cell: (r) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-foreground">#{r.number}</span>
            <span className="truncate text-sm font-medium text-foreground">{r.suiteName}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {r.branch} · {r.commitSha.slice(0, 7)}
          </p>
        </div>
      ),
    },
    { id: "state", header: "State", sortKey: "state", cell: (r) => <StatePill state={r.state} /> },
    { id: "trigger", header: "Trigger", sortKey: "trigger", hideBelow: "lg", cell: (r) => <TriggerPill trigger={r.trigger} /> },
    { id: "runner", header: "Runner", hideBelow: "xl", cell: (r) => <RunnerPill runner={r.runner} /> },
    {
      id: "environment",
      header: "Environment",
      hideBelow: "lg",
      cell: (r) => <span className="text-sm text-muted-foreground">{r.environmentName}</span>,
    },
    {
      id: "totals",
      header: "Results",
      cell: (r) => (
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-success">{r.totals.passed}P</span>
          <span className="text-critical">{r.totals.failed}F</span>
          <span className="text-muted-foreground">{r.totals.skipped}S</span>
        </div>
      ),
    },
    {
      id: "duration",
      header: "Duration",
      align: "right",
      hideBelow: "md",
      sortKey: "durationMs",
      cell: (r) => (
        <span className="font-mono text-xs text-muted-foreground">{formatDuration(r.durationMs)}</span>
      ),
    },
    {
      id: "startedAt",
      header: "Started",
      align: "right",
      sortKey: "startedAt",
      cell: (r) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">{relativeTime(r.startedAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test Runs"
        description="Execution history with results, durations, flakiness and artifacts."
      />

      <DataGrid
        columns={columns}
        rows={data?.items}
        rowKey={(r) => r.id}
        isLoading={isPending}
        isError={isError}
        isFetching={isFetching}
        onRetry={() => refetch()}
        emptyTitle="No runs match these filters"
        emptyDescription="Adjust the filters or trigger a new run from a suite."
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search runs, branches, commits…"
        toolbar={
          <>
            {[
              { value: state, set: setState, label: "State", options: ["queued", "starting", "running", "waiting", "retrying", "completed", "failed", "cancelled"] },
              { value: trigger, set: setTrigger, label: "Trigger", options: ["manual", "schedule", "git-push", "pull-request", "api"] },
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
                <SelectTrigger className="h-9 w-[140px] text-xs" aria-label={`Filter by ${f.label.toLowerCase()}`}>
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
            <Select
              value={environmentId}
              onValueChange={(v) => {
                setEnvironmentId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[150px] text-xs" aria-label="Filter by environment">
                <SelectValue placeholder="Environment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All environments</SelectItem>
                {(environments ?? []).map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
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
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={async () => {
                await Promise.all(ids.map((id) => executionService.cancel(id)));
                toast.success(`${ids.length} runs cancelled`);
                reset();
              }}
            >
              <Ban className="size-3" /> Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={async () => {
                await Promise.all(ids.map((id) => executionService.retryFailed(id)));
                toast.success(`${ids.length} runs queued for retry`);
                reset();
              }}
            >
              <RotateCcw className="size-3" /> Retry
            </Button>
          </>
        )}
        onExportCsv={async () => {
          downloadBlob(await executionService.export(params), "test-runs.csv");
          toast.success("Runs exported as CSV");
        }}
        page={page}
        pageSize={PAGE_SIZE}
        total={data?.total ?? 0}
        onPageChange={setPage}
        onRowClick={(r) => navigate({ to: "/automation/runs/$runId", params: { runId: r.id } })}
        rowActions={(r) => (
          <div className="flex items-center justify-end gap-1">
            {(r.state === "running" || r.state === "queued" || r.state === "retrying" || r.state === "starting") && (
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={`Cancel run ${r.number}`}
                onClick={(e) => {
                  e.stopPropagation();
                  void cancelRun(r);
                }}
              >
                <Ban className="size-3.5" />
              </Button>
            )}
            {(r.state === "failed" || r.state === "completed" || r.state === "cancelled") && (
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={`Retry run ${r.number}`}
                onClick={(e) => {
                  e.stopPropagation();
                  void retryRun(r);
                }}
              >
                <RotateCcw className="size-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label={`Download artifacts for run ${r.number}`}
              onClick={async (e) => {
                e.stopPropagation();
                toast.success(`${r.artifactCount} artifacts queued for download`);
              }}
            >
              <Download className="size-3.5" />
            </Button>
          </div>
        )}
      />
    </div>
  );
}
