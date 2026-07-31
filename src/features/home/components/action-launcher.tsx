import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ToneBadge } from "@/shared/components";
import type { ActionStatus, SuggestedAction } from "@/services/home";
import { homeIcon } from "../icon-map";

const statusTone = {
  ready: "info",
  running: "success",
  attention: "medium",
  completed: "muted",
} as const;

const statusLabel: Record<ActionStatus, string> = {
  ready: "Ready",
  running: "Running",
  attention: "Attention required",
  completed: "Completed",
};

export function ActionLauncher({
  actions,
  pendingId,
  onExecute,
}: {
  actions: SuggestedAction[];
  pendingId: string | null;
  onExecute: (action: SuggestedAction) => void;
}) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {actions.map((action) => {
        const Icon = homeIcon(action.icon);
        const busy = pendingId === action.id;
        return (
          <button
            key={action.id}
            type="button"
            disabled={Boolean(pendingId)}
            aria-busy={busy}
            onClick={() => onExecute(action)}
            className={cn(
              "group panel flex flex-col gap-2 p-3 text-left transition-all duration-200",
              "hover:-translate-y-0.5 hover:border-primary/40 disabled:pointer-events-none",
              pendingId && !busy && "opacity-60",
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground transition-colors",
                  "group-hover:bg-primary/10 group-hover:text-primary",
                  action.status === "attention" && "bg-critical/10 text-critical",
                )}
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">{action.label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                  {action.description}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
              <span className="truncate font-mono text-[10px] text-muted-foreground">{action.contextLabel}</span>
              <ToneBadge tone={statusTone[action.status]}>
                {busy ? "Working…" : statusLabel[action.status]}
              </ToneBadge>
            </div>
            <span className="text-[10px] text-muted-foreground">{action.statusDetail}</span>
          </button>
        );
      })}
    </div>
  );
}
