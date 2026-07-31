import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Ban, Gauge, Layers, Rocket, Timer, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/common/stat-card";
import { PriorityPill, RunnerPill, StatePill, TriggerPill } from "../components/pills";
import { queueQuery, environmentsQuery } from "../queries";
import { executionService } from "@/services/automation";
import type { QueueItem } from "@/services/automation/types";
import { relativeTime, titleCase } from "../lib/format";
import type { MetricCard } from "@/services/types";

export function ExecutionQueuePage() {
  const qc = useQueryClient();
  const [state, setState] = useState("all");
  const [priority, setPriority] = useState("all");
  const [environment, setEnvironment] = useState("all");

  const { data, isPending, isError, refetch, isFetching } = useQuery(queueQuery());
  const { data: environments } = useQuery(environmentsQuery());

  const items = data ?? [];
  const filtered = useMemo(
    () =>
      items.filter(
        (i) =>
          (state === "all" || i.state === state) &&
          (priority === "all" || i.priority === priority) &&
          (environment === "all" || i.environmentName === environment),
      ),
    [items, state, priority, environment],
  );

  const setQueue = (updater: (prev: QueueItem[]) => QueueItem[]) => {
    qc.setQueryData<QueueItem[]>(queueQuery().queryKey, (prev) => updater(prev ?? []));
  };

  // TODO: backend endpoint POST /automation/queue/{id}/position (ASP.NET Core, Volume 6)
  const move = async (id: string, direction: -1 | 1) => {
    const current = qc.getQueryData<QueueItem[]>(queueQuery().queryKey) ?? items;
    const from = current.findIndex((q) => q.id === id);
    if (from < 0) return;
    const to = from + direction;
    if (to < 0 || to >= current.length) return;
    setQueue((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next.map((q, i) => ({ ...q, position: i + 1 }));
    });
    try {
      await executionService.reprioritise(id, to);
      toast.success("Queue order updated");
    } catch {
      toast.error("Failed to update queue order");
      refetch();
    }
  };

  // TODO: backend endpoint POST /automation/queue/{id}/promote (ASP.NET Core, Volume 6)
  const promote = async (id: string) => {
    setQueue((prev) => {
      const next = [...prev];
      const from = next.findIndex((q) => q.id === id);
      if (from <= 0) return prev;
      const [moved] = next.splice(from, 1);
      next.unshift(moved);
      return next.map((q, i) => ({ ...q, position: i + 1 }));
    });
    try {
      await executionService.reprioritise(id, 0);
      toast.success("Item promoted to front of queue");
    } catch {
      toast.error("Failed to promote item");
      refetch();
    }
  };

  const cancel = async (id: string) => {
    setQueue((prev) => prev.filter((q) => q.id !== id).map((q, i) => ({ ...q, position: i + 1 })));
    try {
      await executionService.dequeue(id);
      toast.success("Execution removed from queue");
    } catch {
      toast.error("Failed to cancel queued execution");
      refetch();
    }
  };

  const environmentNames = Array.from(new Set(items.map((i) => i.environmentName)));

  const capacity: MetricCard[] = [
    { id: "depth", label: "Queue depth", value: items.length, unit: "count", intent: "default" },
    {
      id: "running",
      label: "Starting now",
      value: items.filter((i) => i.state === "starting").length,
      unit: "count",
      intent: "success",
    },
    {
      id: "waiting",
      label: "Waiting on capacity",
      value: items.filter((i) => i.state === "waiting").length,
      unit: "count",
      intent: "warning",
    },
    {
      id: "environments",
      label: "Environments in use",
      value: new Set(items.map((i) => i.environmentName)).size,
      unit: "count",
      intent: "default",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Execution Queue"
        description="Live queue, concurrency limits and priority ordering across every environment."
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <Gauge className="size-3.5" /> Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {capacity.map((m) => (
          <StatCard key={m.id} metric={m} icon={<Layers className="size-4" />} />
        ))}
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <p className="mr-auto text-sm font-medium text-foreground">
            {filtered.length} of {items.length} queued executions
          </p>
          {[
            { value: state, set: setState, label: "State", options: ["queued", "starting", "waiting"] },
            { value: priority, set: setPriority, label: "Priority", options: ["critical", "high", "medium", "low"] },
            { value: environment, set: setEnvironment, label: "Environment", options: environmentNames },
          ].map((f) => (
            <Select key={f.label} value={f.value} onValueChange={f.set}>
              <SelectTrigger className="h-9 w-[150px] text-xs">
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
        </div>

        {isPending ? (
          <LoadingRows rows={5} columns={6} />
        ) : isError ? (
          <ErrorState description="Could not load the execution queue." onRetry={() => refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Queue is empty"
            description="No executions match these filters. Runs triggered manually or via schedule will appear here."
            icon={<Timer className="size-5" />}
          />
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((item, idx) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="flex w-10 shrink-0 flex-col items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6"
                    aria-label="Move up in queue"
                    disabled={idx === 0}
                    onClick={() => move(item.id, -1)}
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <span className="font-mono text-xs text-muted-foreground">{item.position}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6"
                    aria-label="Move down in queue"
                    disabled={idx === filtered.length - 1}
                    onClick={() => move(item.id, 1)}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium text-foreground">{item.suiteName}</span>
                    <StatePill state={item.state} />
                    <PriorityPill priority={item.priority} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{item.environmentName}</span>
                    <span>·</span>
                    <RunnerPill runner={item.runner} />
                    <span>·</span>
                    <span>{item.browserLabel}</span>
                    <span>·</span>
                    <TriggerPill trigger={item.trigger} />
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" /> {item.requestedBy}
                    </span>
                    <span>·</span>
                    <span>Queued {relativeTime(item.queuedAt)}</span>
                    <span>·</span>
                    <span>ETA ~{Math.round(item.estimatedStartInSeconds / 60)}m</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    aria-label={`Promote ${item.suiteName} to front of queue`}
                    disabled={idx === 0}
                    onClick={() => promote(item.id)}
                  >
                    <Rocket className="size-3" /> Promote
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-critical hover:text-critical"
                    aria-label={`Cancel ${item.suiteName} execution`}
                    onClick={() => cancel(item.id)}
                  >
                    <Ban className="size-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
