import { Link } from "@tanstack/react-router";
import { CheckCircle2, CircleDashed, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { ToneBadge } from "@/shared/components";
import type { Mission } from "@/services/home";

const stateIcon = {
  done: CheckCircle2,
  running: Loader2,
  pending: CircleDashed,
  failed: XCircle,
} as const;

export function MissionControl({
  mission,
  onCancel,
  onExit,
}: {
  mission: Mission;
  onCancel: () => void;
  onExit: () => void;
}) {
  const eta = `${Math.floor(mission.etaSeconds / 60)}m ${mission.etaSeconds % 60}s`;
  const current = mission.stages.find((s) => s.id === mission.currentStageId);

  return (
    <div className="space-y-4">
      <section className="panel relative overflow-hidden p-5">
        <div aria-hidden className="home-aurora" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Mission Control
            </p>
            <h1 className="mt-1 truncate text-xl font-semibold">{mission.target}</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {mission.status === "completed"
                ? "Analysis complete — review the findings across your modules."
                : mission.status === "failed"
                  ? "Analysis cancelled."
                  : `Current stage: ${current?.label ?? "—"} · ETA ${eta}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ToneBadge
              tone={mission.status === "completed" ? "success" : mission.status === "failed" ? "critical" : "info"}
            >
              {mission.status === "running" ? "Running" : mission.status === "completed" ? "Completed" : "Cancelled"}
            </ToneBadge>
            {mission.status === "running" ? (
              <Button variant="outline" size="sm" onClick={onCancel}>
                Cancel analysis
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={onExit}>
                Back to Home
              </Button>
            )}
          </div>
        </div>
        <div className="relative mt-5 space-y-1.5">
          <Progress value={mission.progress} className="h-2" />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="tabular-nums">{mission.progress}% complete</span>
            <span className="tabular-nums">{mission.status === "running" ? `ETA ${eta}` : "Finished"}</span>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold">Pipeline</h2>
          <ol className="space-y-2">
            {mission.stages.map((stage) => {
              const Icon = stateIcon[stage.state];
              return (
                <li
                  key={stage.id}
                  className={cn(
                    "flex items-start gap-3 rounded-md border border-transparent px-2 py-2 transition-colors",
                    stage.state === "running" && "border-border bg-muted/40",
                  )}
                >
                  <Icon
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      stage.state === "done" && "text-success",
                      stage.state === "running" && "animate-spin text-info",
                      stage.state === "failed" && "text-critical",
                      stage.state === "pending" && "text-muted-foreground",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{stage.label}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{stage.description}</p>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{stage.progress}%</span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="panel flex min-h-[320px] flex-col p-4">
          <h2 className="mb-3 text-sm font-semibold">Live logs</h2>
          <div className="flex-1 overflow-auto rounded-md border border-border bg-background/60 p-3 font-mono text-[11px] leading-relaxed">
            {mission.stages.flatMap((stage) =>
              stage.logs.map((log, index) => (
                <p key={`${stage.id}-${index}`} className="text-muted-foreground">
                  <span className="text-primary">[{stage.id}]</span> {log}
                </p>
              )),
            )}
            {mission.status === "running" && <p className="animate-pulse text-muted-foreground">▍</p>}
          </div>
          {mission.status === "completed" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/reports">Executive report</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/remediation/findings">Review findings</Link>
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
