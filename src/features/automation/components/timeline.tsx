import { cn } from "@/lib/utils";
import type { ExecutionState, ExecutionTimelineEvent } from "@/services/automation/types";
import { formatDuration, formatDateTime } from "../lib/format";

const stateTone: Record<ExecutionState, string> = {
  queued: "border-border bg-muted text-muted-foreground",
  starting: "border-info/40 bg-info/15 text-info",
  running: "border-info/40 bg-info/15 text-info",
  waiting: "border-medium/40 bg-medium/15 text-medium",
  retrying: "border-high/40 bg-high/15 text-high",
  completed: "border-success/40 bg-success/15 text-success",
  failed: "border-critical/40 bg-critical/15 text-critical",
  cancelled: "border-border bg-muted text-muted-foreground",
};

export function ExecutionTimeline({ events }: { events: ExecutionTimelineEvent[] }) {
  return (
    <ol className="relative space-y-4 pl-6">
      <span className="absolute left-[9px] top-2 bottom-2 w-px bg-border" aria-hidden />
      {events.map((event) => (
        <li key={event.id} className="relative">
          <span
            className={cn(
              "absolute -left-6 top-0.5 grid size-[18px] place-items-center rounded-full border",
              stateTone[event.state],
            )}
          >
            <span className="size-1.5 rounded-full bg-current" />
          </span>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-sm font-medium text-foreground">{event.label}</p>
            <span className="font-mono text-[11px] text-muted-foreground">
              {formatDateTime(event.at)}
            </span>
            {event.durationMs !== undefined && (
              <span className="font-mono text-[11px] text-muted-foreground">
                · {formatDuration(event.durationMs)}
              </span>
            )}
          </div>
          {event.detail && (
            <p className="mt-0.5 text-xs text-muted-foreground">{event.detail}</p>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Horizontal state machine strip: queued → … → completed. */
export function ExecutionStateStrip({ current }: { current: ExecutionState }) {
  const order: ExecutionState[] = ["queued", "starting", "running", "waiting", "retrying", "completed"];
  const terminal: ExecutionState[] = ["completed", "failed", "cancelled"];
  const activeIndex = order.indexOf(current);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {order.map((state, i) => {
        const reached = terminal.includes(current) ? true : i <= activeIndex;
        const isCurrent = state === current;
        return (
          <div key={state} className="flex items-center gap-1.5">
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors",
                isCurrent
                  ? stateTone[state]
                  : reached
                    ? "border-border bg-muted text-foreground"
                    : "border-dashed border-border text-muted-foreground/60",
              )}
            >
              {state}
            </span>
            {i < order.length - 1 && <span className="h-px w-3 bg-border" />}
          </div>
        );
      })}
      {terminal.includes(current) && current !== "completed" && (
        <span className={cn("rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider", stateTone[current])}>
          {current}
        </span>
      )}
    </div>
  );
}
