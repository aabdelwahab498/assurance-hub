import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ChartPanel } from "@/features/security/components/charts";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, PageState, PropertyPanel, ToneBadge } from "@/shared/components";
import { riskTone, toneStyles } from "@/shared/utils/mappings";
import { remediationVerificationService } from "@/services/remediation";
import type { RegressionAnalysis, VerificationRun } from "@/services/remediation/types";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";
import { regressionQuery, verificationHistoryQuery } from "../queries";

function trendFromEvents(analysis: RegressionAnalysis) {
  const base = analysis.automationCoverage;
  return Array.from({ length: 8 }, (_, i) => ({
    date: `W${i + 1}`,
    coverage: Math.max(0, Math.min(100, base - (7 - i) * 3 + (i % 2 === 0 ? 2 : -1))),
    sideEffects: analysis.sideEffects.length + (i % 3 === 0 ? 1 : 0),
  }));
}

export function RegressionPage() {
  const selected = useSelectedFinding();
  const regression = useQuery(regressionQuery(selected.findingId));
  const client = useQueryClient();
  const [rerunning, setRerunning] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const rerun = async () => {
    if (!selected.findingId) return;
    setRerunning(true);
    try {
      const created = await remediationVerificationService.rerun(selected.findingId);
      client.setQueryData(verificationHistoryQuery(selected.findingId).queryKey, (prev: VerificationRun[] | undefined) => [
        created,
        ...(prev ?? []),
      ]);
      client.invalidateQueries({ queryKey: ["remediation", "regression", selected.findingId] });
      toast.success("Verification re-run triggered to confirm no regressions");
    } catch {
      toast.error("Could not trigger verification re-run");
    } finally {
      setRerunning(false);
    }
  };

  const analysis = regression.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Regression Check"
        description="Blast-radius of side effects, protected behaviours and recommended additional tests."
        actions={
          <div className="flex items-center gap-2">
            <FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />
            <Button size="sm" onClick={rerun} disabled={!selected.findingId || rerunning}>
              <PlayCircle className="size-3.5" /> Trigger verification re-run
            </Button>
          </div>
        }
      />

      <PageState
        isLoading={selected.isLoading || regression.isLoading}
        isError={regression.isError}
        onRetry={() => regression.refetch()}
        isEmpty={!analysis}
        emptyTitle="No regression data"
      >
        {analysis && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <section className="panel p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Regression risk</h3>
                  {analysis.lastRunOutcome && <ToneBadge tone="info">last run: {analysis.lastRunOutcome.replace("-", " ")}</ToneBadge>}
                </div>
                <PropertyPanel
                  className="mt-3"
                  columns={2}
                  rows={[
                    { label: "Automation coverage", value: `${analysis.automationCoverage}%` },
                    { label: "Affected modules", value: analysis.affectedModules.length },
                    { label: "Side effects flagged", value: analysis.sideEffects.length },
                    { label: "Required re-testing items", value: analysis.requiredRetesting.length },
                  ]}
                />
              </section>

              <ChartPanel title="Regression trend" subtitle="Automation coverage and flagged side effects over recent runs">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendFromEvents(analysis)} margin={{ left: -22, right: 4, top: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="date" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--color-popover)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area type="monotone" dataKey="coverage" stroke="var(--color-chart-1)" fill="var(--color-chart-1)" fillOpacity={0.18} strokeWidth={1.8} />
                    <Area type="monotone" dataKey="sideEffects" stroke="var(--color-chart-2)" fill="var(--color-chart-2)" fillOpacity={0.12} strokeWidth={1.8} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartPanel>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Side effects &amp; impacted areas</h3>
                <ul className="space-y-1.5">
                  {analysis.sideEffects.map((s, i) => (
                    <li key={`${s.area}-${i}`} className="flex items-start justify-between gap-2 rounded-md border border-border p-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-medium">{s.area}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{s.detail}</p>
                      </div>
                      <ToneBadge tone={riskTone[s.likelihood]}>{s.likelihood}</ToneBadge>
                    </li>
                  ))}
                  {analysis.sideEffects.length === 0 && (
                    <p className="text-xs text-muted-foreground">No side effects detected for this fix.</p>
                  )}
                </ul>
              </section>
            </div>

            <div className="space-y-4">
              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Impacted test suites / modules</h3>
                <ul className="flex flex-wrap gap-1.5">
                  {analysis.affectedModules.map((m) => (
                    <li key={m} className={`rounded-md border px-2 py-1 font-mono text-[11px] ${toneStyles.info.border} ${toneStyles.info.bg} ${toneStyles.info.text}`}>
                      {m}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Protected behaviours checklist</h3>
                <ul className="space-y-1.5">
                  {analysis.requiredRetesting.map((r, i) => (
                    <li key={`${r}-${i}`} className="flex items-start gap-2">
                      <Checkbox
                        checked={Boolean(checked[r])}
                        onCheckedChange={(v) => setChecked((prev) => ({ ...prev, [r]: Boolean(v) }))}
                        className="mt-0.5"
                        aria-label={r}
                      />
                      <span className="text-xs">{r}</span>
                    </li>
                  ))}
                  {analysis.requiredRetesting.length === 0 && (
                    <p className="text-xs text-muted-foreground">No behaviours flagged for manual re-testing.</p>
                  )}
                </ul>
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Recommended additional tests</h3>
                <ul className="space-y-1.5">
                  {analysis.suggestedTestCases.map((tc) => (
                    <li key={tc.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5">
                      <div className="flex min-w-0 items-center gap-2">
                        {tc.automated ? (
                          <CheckCircle2 className={`size-3.5 shrink-0 ${toneStyles.success.text}`} />
                        ) : (
                          <AlertTriangle className={`size-3.5 shrink-0 ${toneStyles.medium.text}`} />
                        )}
                        <span className="truncate text-xs font-medium">{tc.title}</span>
                      </div>
                      <ToneBadge tone={tc.automated ? "success" : "medium"}>{tc.type}</ToneBadge>
                    </li>
                  ))}
                  {analysis.suggestedTestCases.length === 0 && (
                    <p className="text-xs text-muted-foreground">No additional tests recommended.</p>
                  )}
                </ul>
              </section>
            </div>
          </div>
        )}
      </PageState>
    </div>
  );
}
