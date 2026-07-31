import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, Ban, Download, RotateCcw, PlayCircle } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { ErrorState, LoadingRows } from "@/components/common/data-states";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatePill, ResultPill, RunnerPill, TriggerPill } from "../components/pills";
import { ExecutionTimeline, ExecutionStateStrip } from "../components/timeline";
import { TerminalViewer } from "../components/viewers";
import { runQuery } from "../queries";
import { executionService, artifactService } from "@/services/automation";
import { downloadBlob, formatDuration, formatBytes, relativeTime } from "../lib/format";

export function RunDetailPage({ runId }: { runId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [following, setFollowing] = useState(true);
  const { data, isPending, isError, refetch } = useQuery(runQuery(runId));

  const reset = () => qc.invalidateQueries({ queryKey: ["automation", "run", runId] });

  if (isPending) {
    return (
      <div className="space-y-4">
        <LoadingRows rows={4} columns={4} />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorState onRetry={() => refetch()} description="This run could not be loaded." />;
  }

  const { run, logs, timeline, steps, artifacts } = data;
  const active = run.state === "running" || run.state === "queued" || run.state === "starting" || run.state === "retrying";

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="size-7" asChild aria-label="Back to runs">
          <Link to="/automation/runs">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <span className="text-xs text-muted-foreground">Test Runs</span>
      </div>

      <PageHeader
        title={`Run #${run.number} · ${run.suiteName}`}
        description={`${run.branch} · ${run.commitSha.slice(0, 7)} · triggered by ${run.triggeredBy}`}
        meta={
          <>
            <StatePill state={run.state} />
            <TriggerPill trigger={run.trigger} />
            <RunnerPill runner={run.runner} />
          </>
        }
        actions={
          <>
            {active && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await executionService.cancel(run.id);
                  toast.success(`Run #${run.number} cancelled`);
                  reset();
                }}
              >
                <Ban className="size-3.5" /> Cancel
              </Button>
            )}
            {!active && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await executionService.retryFailed(run.id);
                  toast.success(`Run #${run.number} queued for retry`);
                  reset();
                }}
              >
                <RotateCcw className="size-3.5" /> Retry failed
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const next = await executionService.restart(run.id);
                toast.success(`Re-run #${next.number} started`);
                navigate({ to: "/automation/runs/$runId", params: { runId: next.id } });
              }}
            >
              <PlayCircle className="size-3.5" /> Re-run
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (artifacts.length === 0) {
                  toast.info("No artifacts available for this run");
                  return;
                }
                for (const artifact of artifacts) {
                  downloadBlob(await artifactService.download(artifact.id), artifact.name);
                }
                toast.success(`${artifacts.length} artifacts downloaded`);
              }}
            >
              <Download className="size-3.5" /> Download artifacts
            </Button>
          </>
        }
      />

      <div className="panel space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <ExecutionStateStrip current={run.state} />
          <span className="font-mono text-xs text-muted-foreground">{formatDuration(run.durationMs)}</span>
        </div>
        <Progress value={run.progressPercent} className="h-2" />
        {run.currentStep && <p className="text-xs text-muted-foreground">Current step: {run.currentStep}</p>}
        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-muted-foreground">
          <span className="text-success">{run.totals.passed} passed</span>
          <span className="text-critical">{run.totals.failed} failed</span>
          <span className="text-high">{run.totals.blocked} blocked</span>
          <span>{run.totals.skipped} skipped</span>
          <span className="text-medium">{run.totals.flaky} flaky</span>
        </div>
      </div>

      <Tabs defaultValue="steps" className="space-y-4">
        <TabsList>
          <TabsTrigger value="steps">Steps</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="artifacts">Artifacts</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
        </TabsList>

        <TabsContent value="steps" className="panel divide-y divide-border">
          {steps.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No step results recorded yet.</p>
          ) : (
            steps.map((step) => (
              <div key={step.stepId} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    {step.order}. {step.description}
                  </p>
                  {step.error && <p className="mt-0.5 truncate text-xs text-critical">{step.error}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">{formatDuration(step.durationMs)}</span>
                  <ResultPill status={step.status} />
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="logs">
          <TerminalViewer
            logs={logs}
            following={following}
            onToggleFollow={() => setFollowing((f) => !f)}
            onDownload={() => {
              const text = logs.map((l) => `[${l.timestamp}] ${l.level.toUpperCase()} ${l.source} ${l.message}`).join("\n");
              downloadBlob(new Blob([text], { type: "text/plain" }), `run-${run.number}-logs.txt`);
              toast.success("Logs downloaded");
            }}
          />
        </TabsContent>

        <TabsContent value="timeline" className="panel p-5">
          <ExecutionTimeline events={timeline} />
        </TabsContent>

        <TabsContent value="artifacts" className="panel divide-y divide-border">
          {artifacts.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No artifacts captured for this run.</p>
          ) : (
            artifacts.map((artifact) => (
              <div key={artifact.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">{artifact.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {artifact.kind} · {formatBytes(artifact.sizeBytes)} · {relativeTime(artifact.createdAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0"
                  aria-label={`Download ${artifact.name}`}
                  onClick={async () => {
                    downloadBlob(await artifactService.download(artifact.id), artifact.name);
                    toast.success(`${artifact.name} downloaded`);
                  }}
                >
                  <Download className="size-3.5" />
                </Button>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="resources" className="panel grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "CPU", value: `${run.resources.cpuPercent}%`, progress: run.resources.cpuPercent },
            {
              label: "Memory",
              value: `${run.resources.memoryMb} / ${run.resources.memoryLimitMb} MB`,
              progress: (run.resources.memoryMb / run.resources.memoryLimitMb) * 100,
            },
            { label: "Network", value: `${run.resources.networkKbps} Kbps`, progress: undefined },
            { label: "Environment", value: run.environmentName, progress: undefined },
          ].map((metric) => (
            <div key={metric.label} className="rounded-lg border border-border p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{metric.label}</p>
              <p className="mt-1 text-sm font-semibold text-foreground">{metric.value}</p>
              {metric.progress !== undefined && <Progress value={metric.progress} className="mt-2 h-1.5" />}
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
