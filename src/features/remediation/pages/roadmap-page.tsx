import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock3, GitBranch, Sparkles, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageState, SeverityBadge, StatisticCard, ToneBadge } from "@/shared/components";
import { severityTone } from "@/shared/utils/mappings";
import { remediationFindingsQuery, remediationRoadmapQuery } from "../queries";
import { useSelectedFinding } from "../use-selected-finding";

export function RoadmapPage() {
  const roadmapQuery = useQuery(remediationRoadmapQuery());
  const findingsQuery = useQuery(remediationFindingsQuery({ page: 1, pageSize: 200 }));
  const { select } = useSelectedFinding();
  const navigate = useNavigate();

  const phases = roadmapQuery.data ?? [];
  const findingsById = new Map((findingsQuery.data?.items ?? []).map((f) => [f.id, f]));

  const totalHours = phases.reduce((s, p) => s + p.estimatedHours, 0);
  const totalFindings = phases.reduce((s, p) => s + p.findingCount, 0);
  const criticalPhases = phases.filter((p) => p.severity === "critical").length;

  const chartData = [...phases]
    .sort((a, b) => a.order - b.order)
    .map((p) => ({ name: `Phase ${p.order}`, hours: p.estimatedHours, findings: p.findingCount }));

  const openInFixWorkspace = (findingId: string) => {
    select(findingId);
    navigate({ to: "/remediation/fix" });
  };

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <Sparkles className="size-4 text-muted-foreground" />
          <div>
            <h1 className="text-sm font-semibold">AI Remediation Roadmap</h1>
            <p className="text-xs text-muted-foreground">
              A priority-ordered sequencing plan generated from open findings, risk and dependency graphs.
            </p>
          </div>
        </div>
      </div>

      <PageState
        isLoading={roadmapQuery.isLoading}
        isError={roadmapQuery.isError}
        onRetry={() => roadmapQuery.refetch()}
        isEmpty={!roadmapQuery.isLoading && phases.length === 0}
        emptyTitle="No roadmap generated yet"
        emptyDescription="Once findings are triaged the AI will sequence them into phases here."
      >
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatisticCard label="Total phases" value={phases.length} />
            <StatisticCard label="Total effort" value={`${totalHours}h`} hint="Estimated engineering hours" />
            <StatisticCard label="Findings covered" value={totalFindings} />
            <StatisticCard label="Critical phases" value={criticalPhases} tone={criticalPhases ? "critical" : "default"} />
          </section>

          <section className="panel p-4">
            <h3 className="mb-3 text-sm font-semibold">Sequencing timeline</h3>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    formatter={(value: number, key: string) => [value, key === "hours" ? "Hours" : "Findings"]}
                  />
                  <Bar dataKey="hours" name="Hours" radius={[4, 4, 0, 0]} className="fill-primary" />
                  <Bar dataKey="findings" name="Findings" radius={[4, 4, 0, 0]} className="fill-info" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="space-y-3">
            {[...phases]
              .sort((a, b) => a.order - b.order)
              .map((phase) => (
                <div key={phase.id} className="panel p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold">
                        {phase.order}
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold">{phase.title}</p>
                        <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">{phase.rationale}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={phase.severity} />
                      <ToneBadge tone="muted">
                        <Clock3 className="size-3" /> {phase.estimatedHours}h
                      </ToneBadge>
                    </div>
                  </div>
                  {phase.blockedBy && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Blocked by: <span className="font-medium text-foreground">{phase.blockedBy}</span>
                    </p>
                  )}
                  <div className="mt-3 space-y-1.5">
                    {phase.findingIds.map((id) => {
                      const finding = findingsById.get(id);
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-3 rounded-md border border-border px-2.5 py-1.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium">{finding?.title ?? id}</p>
                            {finding && (
                              <p className="truncate text-[11px] text-muted-foreground">
                                {finding.file}:{finding.line}
                              </p>
                            )}
                          </div>
                          {finding && <SeverityBadge severity={finding.severity} />}
                          <Button variant="outline" size="sm" className="h-7 shrink-0 text-[11px]" onClick={() => openInFixWorkspace(id)}>
                            <Wrench className="size-3" /> Fix
                          </Button>
                        </div>
                      );
                    })}
                    {phase.findingIds.length === 0 && (
                      <p className="text-[11px] text-muted-foreground">No findings grouped into this phase.</p>
                    )}
                  </div>
                </div>
              ))}
          </section>
        </div>
      </PageState>
    </div>
  );
}
