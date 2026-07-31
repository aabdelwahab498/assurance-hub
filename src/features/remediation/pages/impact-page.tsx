import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Boxes, Database, Users, Workflow } from "lucide-react";
import { PageHeader, PageState, PropertyPanel, ToneBadge } from "@/shared/components";
import { toneStyles } from "@/shared/utils/mappings";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";
import { impactAnalysisQuery } from "../queries";

export function ImpactPage() {
  const selected = useSelectedFinding();
  const query = useQuery(impactAnalysisQuery(selected.findingId));
  const impact = query.data;

  const grouped = useMemo(() => {
    if (!impact) return new Map<string, { id: string; label: string }[]>();
    const map = new Map<string, { id: string; label: string }[]>();
    impact.graph.nodes.forEach((n) => {
      map.set(n.kind, [...(map.get(n.kind) ?? []), { id: n.id, label: n.label }]);
    });
    return map;
  }, [impact]);

  const nodeLabel = (id: string) => impact?.graph.nodes.find((n) => n.id === id)?.label ?? id;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Impact Analysis"
        description="Blast radius, dependency graph and change-impact of applying the proposed fix."
        actions={<FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />}
      />

      <PageState
        isLoading={selected.isLoading || query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        isEmpty={!selected.findingId || !impact}
        emptyTitle="No impact analysis available"
      >
        {impact && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Blast radius</h3>
                <PropertyPanel
                  columns={2}
                  rows={[
                    { label: "Files affected", value: impact.filesAffected },
                    { label: "Users impacted", value: impact.usersImpacted.toLocaleString() },
                    { label: "Components affected", value: impact.componentsAffected.length },
                    { label: "Downstream nodes", value: impact.graph.nodes.length },
                  ]}
                />
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <Boxes className="size-3.5" /> Affected modules / services / files
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {impact.componentsAffected.map((c) => (
                    <li key={c} className={`rounded-md border px-2 py-1 font-mono text-[11px] ${toneStyles.info.border} ${toneStyles.info.bg} ${toneStyles.info.text}`}>
                      {c}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <Users className="size-3.5" /> User-facing impact &amp; data exposure
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{impact.performanceImpact}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
                  <Database className="size-3.5 shrink-0" /> {impact.releaseImpact}
                </p>
              </section>
            </div>

            <div className="space-y-4">
              <section className="panel p-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <Workflow className="size-3.5" /> Dependency graph
                </h3>
                <div className="space-y-3">
                  {[...grouped.entries()].map(([kind, nodes]) => (
                    <div key={kind}>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{kind}</p>
                      <ul className="mt-1 flex flex-wrap gap-1.5">
                        {nodes.map((n) => (
                          <li key={n.id} className="rounded-md border border-border bg-muted px-2 py-1 font-mono text-[11px]">
                            {n.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-border pt-3">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Edges</p>
                  <ul className="space-y-1">
                    {impact.graph.edges.map((e, i) => (
                      <li key={i} className="flex items-center gap-1.5 text-[11px]">
                        <span className="font-mono">{nodeLabel(e.from)}</span>
                        <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
                        <span className="font-mono">{nodeLabel(e.to)}</span>
                        <ToneBadge tone="muted" className="ml-auto">{e.kind}</ToneBadge>
                      </li>
                    ))}
                    {impact.graph.edges.length === 0 && (
                      <p className="text-xs text-muted-foreground">No dependency edges recorded.</p>
                    )}
                  </ul>
                </div>
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Change-impact of applying the fix</h3>
                <PropertyPanel
                  columns={1}
                  rows={[
                    { label: "Performance impact", value: impact.performanceImpact },
                    { label: "Release impact", value: impact.releaseImpact },
                  ]}
                />
              </section>
            </div>
          </div>
        )}
      </PageState>
    </div>
  );
}
