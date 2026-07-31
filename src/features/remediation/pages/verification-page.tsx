import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ListChecks, PlayCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ConfirmationDialog,
  PageHeader,
  PageState,
  PropertyPanel,
  TerminalViewer,
  ToneBadge,
} from "@/shared/components";
import { formatDuration, formatDateTime, relativeTime } from "@/shared/utils/format";
import { toneStyles, type TokenTone } from "@/shared/utils/mappings";
import type { ExecutionLogEntry } from "@/services/automation/types";
import { remediationVerificationService } from "@/services/remediation";
import type { VerificationOutcome, VerificationRun, VerificationStep } from "@/services/remediation/types";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";
import { verificationHistoryQuery } from "../queries";

const outcomeTone: Record<VerificationOutcome, TokenTone> = {
  passed: "success",
  failed: "critical",
  "needs-review": "medium",
  running: "info",
};

const stepTone: Record<VerificationStep["status"], TokenTone> = {
  pending: "muted",
  running: "info",
  passed: "success",
  failed: "critical",
};

function stepsToLogs(run: VerificationRun): ExecutionLogEntry[] {
  return run.steps.map((step) => ({
    id: step.id,
    timestamp: step.at ?? run.startedAt,
    level: step.status === "failed" ? "error" : step.status === "running" ? "warn" : "info",
    source: step.label,
    message: step.detail ?? `${step.label} — ${step.status}${step.durationMs ? ` (${formatDuration(step.durationMs)})` : ""}`,
  }));
}

export function VerificationPage() {
  const selected = useSelectedFinding();
  const history = useQuery(verificationHistoryQuery(selected.findingId));
  const client = useQueryClient();
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideOutcome, setOverrideOutcome] = useState<VerificationOutcome>("passed");
  const [rerunning, setRerunning] = useState(false);

  const runs = history.data ?? [];
  const latest = runs[0];

  const rerun = async () => {
    if (!selected.findingId) return;
    setRerunning(true);
    try {
      const created = await remediationVerificationService.rerun(selected.findingId);
      client.setQueryData(verificationHistoryQuery(selected.findingId).queryKey, (prev: VerificationRun[] | undefined) => [
        created,
        ...(prev ?? []),
      ]);
      toast.success("Verification re-run started");
    } catch {
      toast.error("Could not start verification re-run");
    } finally {
      setRerunning(false);
    }
  };

  const applyOverride = async () => {
    if (!latest) return;
    const prev = latest;
    client.setQueryData(verificationHistoryQuery(selected.findingId).queryKey, (data: VerificationRun[] | undefined) =>
      data?.map((r) => (r.id === latest.id ? { ...r, outcome: overrideOutcome } : r)),
    );
    try {
      await remediationVerificationService.setOutcome(latest.id, overrideOutcome);
      toast.success(`Outcome overridden to ${overrideOutcome.replace("-", " ")}`);
    } catch {
      client.setQueryData(verificationHistoryQuery(selected.findingId).queryKey, (data: VerificationRun[] | undefined) =>
        data?.map((r) => (r.id === latest.id ? prev : r)),
      );
      toast.error("Could not override outcome");
    } finally {
      setOverrideOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Verification"
        description="Automated re-testing of applied fixes with step-by-step evidence."
        actions={
          <div className="flex items-center gap-2">
            <FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />
            <Button size="sm" onClick={rerun} disabled={!selected.findingId || rerunning}>
              <PlayCircle className="size-3.5" /> Re-run verification
            </Button>
          </div>
        }
      />

      <PageState
        isLoading={selected.isLoading || history.isLoading}
        isError={history.isError}
        onRetry={() => history.refetch()}
        isEmpty={!selected.findingId || runs.length === 0}
        emptyTitle="No verification runs yet"
        emptyDescription="Trigger a re-run once a fix has been applied to this finding."
      >
        {latest && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <section className="panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">Latest run</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Triggered by {latest.triggeredBy} · {relativeTime(latest.startedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ToneBadge tone={outcomeTone[latest.outcome]}>{latest.outcome.replace("-", " ")}</ToneBadge>
                    <Button size="sm" variant="outline" onClick={() => setOverrideOpen(true)}>
                      Override outcome
                    </Button>
                  </div>
                </div>
                <PropertyPanel
                  className="mt-3"
                  columns={2}
                  rows={[
                    { label: "Started", value: formatDateTime(latest.startedAt) },
                    {
                      label: "Duration",
                      value: latest.finishedAt
                        ? formatDuration(Date.parse(latest.finishedAt) - Date.parse(latest.startedAt))
                        : "In progress",
                    },
                    {
                      label: "Assertions",
                      value: `${latest.steps.filter((s) => s.status === "passed").length}/${latest.steps.length} passed`,
                    },
                    {
                      label: "Coverage",
                      value: `${Math.round((latest.steps.filter((s) => s.status !== "pending").length / Math.max(1, latest.steps.length)) * 100)}%`,
                    },
                  ]}
                />
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Step results</h3>
                <ul className="space-y-1.5">
                  {latest.steps.map((step) => (
                    <li key={step.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5">
                      <div className="flex min-w-0 items-center gap-2">
                        {step.status === "passed" ? (
                          <CheckCircle2 className={`size-3.5 shrink-0 ${toneStyles.success.text}`} />
                        ) : step.status === "failed" ? (
                          <XCircle className={`size-3.5 shrink-0 ${toneStyles.critical.text}`} />
                        ) : (
                          <ListChecks className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <span className="truncate text-xs font-medium">{step.label}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {step.durationMs !== undefined && (
                          <span className="font-mono text-[10px] text-muted-foreground">{formatDuration(step.durationMs)}</span>
                        )}
                        <ToneBadge tone={stepTone[step.status]}>{step.status}</ToneBadge>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Execution logs</h3>
                <TerminalViewer logs={stepsToLogs(latest)} height={280} />
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Before / after evidence</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Before</p>
                    <PropertyPanel rows={latest.before.map((b) => ({ label: b.label, value: b.value }))} />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">After</p>
                    <PropertyPanel rows={latest.after.map((a) => ({ label: a.label, value: a.value }))} />
                  </div>
                </div>
              </section>
            </div>

            <section className="panel p-4">
              <h3 className="mb-2 text-sm font-semibold">Previous runs</h3>
              <ul className="space-y-2">
                {runs.slice(1).map((run) => (
                  <li key={run.id} className="rounded-md border border-border p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">{formatDateTime(run.startedAt)}</span>
                      <ToneBadge tone={outcomeTone[run.outcome]}>{run.outcome.replace("-", " ")}</ToneBadge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">Triggered by {run.triggeredBy}</p>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {run.steps.filter((s) => s.status === "passed").length}/{run.steps.length} steps passed
                    </p>
                  </li>
                ))}
                {runs.length <= 1 && <p className="text-xs text-muted-foreground">No earlier runs recorded.</p>}
              </ul>
            </section>
          </div>
        )}
      </PageState>

      <ConfirmationDialog
        open={overrideOpen}
        onOpenChange={setOverrideOpen}
        title="Override verification outcome"
        description="Manually setting the outcome bypasses automated evidence. This action is recorded for audit."
        confirmLabel="Apply override"
        onConfirm={applyOverride}
      >
        <Select value={overrideOutcome} onValueChange={(v) => setOverrideOutcome(v as VerificationOutcome)}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="passed">Passed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="needs-review">Needs review</SelectItem>
          </SelectContent>
        </Select>
      </ConfirmationDialog>
    </div>
  );
}
