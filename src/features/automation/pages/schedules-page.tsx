import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Download, MoreHorizontal, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmationDialog } from "@/shared/components/confirmation-dialog";
import { DataGrid } from "../components/data-grid";
import type { DataGridColumn } from "../components/data-grid";
import { TriggerPill } from "../components/pills";
import { schedulesQuery, suitesQuery, environmentsQuery, browsersQuery } from "../queries";
import { scheduleService } from "@/services/automation";
import type { Schedule } from "@/services/automation/types";
import { downloadBlob, formatDateTime, relativeTime, titleCase } from "../lib/format";
import { ScheduleDialog, type ScheduleFormValues } from "./schedule-dialog";

const PAGE_SIZE = 10;

function nextRunCountdown(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "due now";
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `in ${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `in ${hours}h`;
  return `in ${Math.round(hours / 24)}d`;
}

export function SchedulesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [cadence, setCadence] = useState("all");
  const [enabled, setEnabled] = useState("all");
  const [environment, setEnvironment] = useState("all");
  const [sortBy, setSortBy] = useState("nextRunAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Schedule | null>(null);
  const [deleting, setDeleting] = useState<Schedule | null>(null);

  const params = {
    search,
    page,
    pageSize: PAGE_SIZE,
    sortBy,
    sortDir,
    filters: { cadence, environmentId: environment },
  };
  const { data, isPending, isError, refetch } = useQuery(schedulesQuery(params));
  const { data: suitesData } = useQuery(suitesQuery({ page: 1, pageSize: 200 }));
  const { data: environments } = useQuery(environmentsQuery());
  const { data: browsers } = useQuery(browsersQuery());

  const filteredItems = (data?.items ?? []).filter(
    (s) => enabled === "all" || (enabled === "enabled" ? s.enabled : !s.enabled),
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ["automation", "schedules"] });

  const toggleSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const setEnabledOptimistic = async (schedule: Schedule, value: boolean) => {
    qc.setQueryData(schedulesQuery(params).queryKey, (prev: typeof data) =>
      prev
        ? { ...prev, items: prev.items.map((s) => (s.id === schedule.id ? { ...s, enabled: value } : s)) }
        : prev,
    );
    try {
      await scheduleService.setEnabled(schedule.id, value);
      toast.success(`${schedule.name} ${value ? "enabled" : "disabled"}`);
    } catch {
      toast.error("Failed to update schedule");
      invalidate();
    }
  };

  const bulkSetEnabled = async (ids: string[], value: boolean) => {
    qc.setQueryData(schedulesQuery(params).queryKey, (prev: typeof data) =>
      prev
        ? { ...prev, items: prev.items.map((s) => (ids.includes(s.id) ? { ...s, enabled: value } : s)) }
        : prev,
    );
    await Promise.all(ids.map((id) => scheduleService.setEnabled(id, value)));
    toast.success(`${ids.length} schedules ${value ? "enabled" : "disabled"}`);
    setSelected([]);
    invalidate();
  };

  const submitSchedule = async (values: ScheduleFormValues) => {
    const suite = suitesData?.items.find((s) => s.id === values.suiteId);
    const env = environments?.find((e) => e.id === values.environmentId);
    const triggers = values.triggers as Schedule["triggers"];
    if (editing) {
      await scheduleService.update(editing.id, {
        ...values,
        triggers,
        suiteName: suite?.name ?? editing.suiteName,
        environmentName: env?.name ?? editing.environmentName,
      });
      toast.success("Schedule updated");
    } else {
      await scheduleService.create({
        ...values,
        triggers,
        suiteName: suite?.name ?? "",
        environmentName: env?.name ?? "",
        humanCadence: values.cronExpression,
        cadence: "cron",
        enabled: true,
        nextRunAt: new Date(Date.now() + 3600_000).toISOString(),
        owner: "You",
      });
      toast.success("Schedule created");
    }
    setEditing(null);
    invalidate();
  };

  const columns: DataGridColumn<Schedule>[] = [
    {
      id: "name",
      header: "Schedule",
      sortKey: "name",
      cell: (s) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{s.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{s.suiteName}</p>
        </div>
      ),
    },
    {
      id: "cadence",
      header: "Cadence",
      sortKey: "cadence",
      cell: (s) => (
        <div className="min-w-0">
          <Badge variant="outline" className="capitalize">
            {s.cadence}
          </Badge>
          <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{s.humanCadence}</p>
        </div>
      ),
    },
    {
      id: "environment",
      header: "Environment",
      sortKey: "environmentName",
      hideBelow: "md",
      cell: (s) => <span className="text-sm text-muted-foreground">{s.environmentName}</span>,
    },
    {
      id: "triggers",
      header: "Triggers",
      hideBelow: "lg",
      cell: (s) => (
        <div className="flex flex-wrap gap-1">
          {s.triggers.map((t) => (
            <TriggerPill key={t} trigger={t} />
          ))}
        </div>
      ),
    },
    {
      id: "nextRun",
      header: "Next run",
      sortKey: "nextRunAt",
      hideBelow: "md",
      cell: (s) => (
        <div className="min-w-0">
          <p className="whitespace-nowrap text-xs font-medium text-foreground">
            {nextRunCountdown(s.nextRunAt)}
          </p>
          <p className="whitespace-nowrap text-[11px] text-muted-foreground">{formatDateTime(s.nextRunAt)}</p>
        </div>
      ),
    },
    {
      id: "lastRun",
      header: "Last run",
      hideBelow: "xl",
      cell: (s) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {s.lastRunAt ? relativeTime(s.lastRunAt) : "Never"}
        </span>
      ),
    },
    {
      id: "enabled",
      header: "Enabled",
      cell: (s) => (
        <Switch
          checked={s.enabled}
          onCheckedChange={(v) => setEnabledOptimistic(s, v)}
          aria-label={`${s.enabled ? "Disable" : "Enable"} ${s.name}`}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Schedules"
        description="Cron based and event driven execution scheduling across suites and environments."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const rows = filteredItems.map((s) => ({
                  name: s.name,
                  suite: s.suiteName,
                  cadence: s.cadence,
                  cron: s.cronExpression,
                  environment: s.environmentName,
                  enabled: s.enabled,
                  nextRunAt: s.nextRunAt,
                }));
                const header = Object.keys(rows[0] ?? { name: "" });
                const csv = [header.join(","), ...rows.map((r) => header.map((h) => `"${String((r as Record<string, unknown>)[h] ?? "")}"`).join(","))].join("\n");
                downloadBlob(new Blob([csv], { type: "text/csv" }), "schedules.csv");
                toast.success("Schedules exported as CSV");
              }}
            >
              <Download className="size-3.5" /> Export
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-3.5" /> New schedule
            </Button>
          </>
        }
      />

      <DataGrid
        columns={columns}
        rows={filteredItems}
        rowKey={(s) => s.id}
        isLoading={isPending}
        isError={isError}
        onRetry={() => refetch()}
        emptyTitle="No schedules configured"
        emptyDescription="Create a schedule to run suites automatically on a cadence or trigger."
        emptyAction={
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="size-3.5" /> New schedule
          </Button>
        }
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search schedules, suites, owners…"
        toolbar={
          <>
            <Select
              value={cadence}
              onValueChange={(v) => {
                setCadence(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[130px] text-xs">
                <SelectValue placeholder="Cadence" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All cadence</SelectItem>
                {["daily", "weekly", "monthly", "cron"].map((o) => (
                  <SelectItem key={o} value={o}>
                    {titleCase(o)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={enabled} onValueChange={setEnabled}>
              <SelectTrigger className="h-9 w-[130px] text-xs">
                <SelectValue placeholder="Enabled" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All schedules</SelectItem>
                <SelectItem value="enabled">Enabled</SelectItem>
                <SelectItem value="disabled">Disabled</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={environment}
              onValueChange={(v) => {
                setEnvironment(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-[150px] text-xs">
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
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => bulkSetEnabled(ids, true)}>
              Enable
            </Button>
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => bulkSetEnabled(ids, false)}>
              Disable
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
              <Button variant="ghost" size="icon" className="size-7" aria-label={`${s.name} actions`}>
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setEditing(s);
                  setDialogOpen(true);
                }}
              >
                <Pencil className="size-3.5" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  await scheduleService.runNow(s.id);
                  toast.success(`${s.name} started`);
                }}
              >
                <Play className="size-3.5" /> Run now
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  await scheduleService.create({
                    name: `${s.name} (copy)`,
                    suiteId: s.suiteId,
                    suiteName: s.suiteName,
                    cadence: s.cadence,
                    cronExpression: s.cronExpression,
                    humanCadence: s.humanCadence,
                    timezone: s.timezone,
                    triggers: s.triggers,
                    environmentId: s.environmentId,
                    environmentName: s.environmentName,
                    browserIds: s.browserIds,
                    enabled: false,
                    nextRunAt: s.nextRunAt,
                    owner: s.owner,
                  });
                  toast.success("Schedule duplicated");
                  invalidate();
                }}
              >
                <Copy className="size-3.5" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem className="text-critical focus:text-critical" onClick={() => setDeleting(s)}>
                <Trash2 className="size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <ScheduleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        schedule={editing}
        suites={suitesData?.items ?? []}
        environments={environments ?? []}
        browsers={browsers ?? []}
        onSubmit={submitSchedule}
      />

      <ConfirmationDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete schedule"
        description={`This will permanently delete "${deleting?.name}". This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          await scheduleService.remove(deleting.id);
          toast.success("Schedule deleted");
          setDeleting(null);
          invalidate();
        }}
      />
    </div>
  );
}
