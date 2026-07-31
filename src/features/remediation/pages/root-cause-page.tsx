import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, PageState, ProgressRing, RiskBadge, ToneBadge } from "@/shared/components";
import { cn } from "@/lib/utils";
import { riskTone } from "@/shared/utils/mappings";
import type { RootCauseNode } from "@/services/remediation/types";
import { rootCauseAnalysisQuery } from "../queries";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";

const kindTone: Record<RootCauseNode["kind"], string> = {
  root: "border-critical/40 bg-critical/10 text-critical",
  cause: "border-medium/40 bg-medium/10 text-medium",
  factor: "border-info/40 bg-info/10 text-info",
  symptom: "border-border bg-muted text-muted-foreground",
};

function TreeNodeView({ node, depth }: { node: RootCauseNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = node.children.length > 0;
  return (
    <div>
      <div
        className={cn("flex items-start gap-2 rounded-md border px-2.5 py-2", kindTone[node.kind])}
        style={{ marginLeft: depth * 16 }}
      >
        {hasChildren ? (
          <button onClick={() => setOpen(!open)} aria-label="Toggle node" className="mt-0.5 shrink-0">
            <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
          </button>
        ) : (
          <span className="mt-0.5 size-3.5 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold">{node.label}</p>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider opacity-70">
              {node.kind} · {node.confidence}%
            </span>
          </div>
          <p className="mt-1 text-[11px] opacity-90">{node.detail}</p>
        </div>
      </div>
      {open && hasChildren && (
        <div className="mt-1.5 space-y-1.5">
          {node.children.map((child) => (
            <TreeNodeView key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function RootCausePage() {
  const selected = useSelectedFinding();
  const analysis = useQuery(rootCauseAnalysisQuery(selected.findingId));

  const regenerate = async () => {
    toast.promise(analysis.refetch(), {
      loading: "Regenerating root cause analysis…",
      success: "Root cause analysis regenerated",
      error: "Could not regenerate analysis",
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Root Cause Analysis"
        description="AI-generated causal tree, contributing factors and prevention guidance for the selected finding."
        actions={
          <div className="flex items-center gap-2">
            <FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />
            <Button size="sm" variant="outline" onClick={regenerate} disabled={analysis.isFetching}>
              <RefreshCw className={cn("size-3.5", analysis.isFetching && "animate-spin")} /> Regenerate analysis
            </Button>
          </div>
        }
      />

      <PageState
        isLoading={selected.isLoading || analysis.isLoading}
        isError={selected.isError || analysis.isError}
        onRetry={() => {
          selected.refetch();
          analysis.refetch();
        }}
        isEmpty={!selected.findingId}
        emptyTitle="No finding selected"
        emptyDescription="Pick a finding from the picker above to generate a root cause analysis."
      >
        {analysis.data && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0 space-y-4">
              <section className="panel p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Sparkles className="size-3.5 text-primary" /> Primary cause
                  </h2>
                  <RiskBadge risk={analysis.data.risk} />
                </div>
                <p className="mt-2 rounded-md border border-critical/30 bg-critical/10 p-3 text-xs text-critical">
                  {analysis.data.tree.label} — {analysis.data.tree.detail}
                </p>
              </section>

              <section className="panel p-4">
                <h2 className="mb-3 text-sm font-semibold">Causal tree</h2>
                <TreeNodeView node={analysis.data.tree} depth={0} />
              </section>

              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-semibold">Why it happened</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">{analysis.data.why}</p>
              </section>

              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-semibold">Prevention guidance</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">{analysis.data.how}</p>
              </section>

              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-semibold">Contributing factors</h2>
                <ul className="space-y-1.5">
                  {analysis.data.contributingFactors.map((factor, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <span className="mt-1 size-1 shrink-0 rounded-full bg-current" />
                      {factor}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-semibold">Affected code paths</h2>
                <ul className="divide-y divide-border">
                  {[selected.finding, ...([] as never[])]
                    .filter(Boolean)
                    .map((f) => (
                      <li key={f!.id} className="flex items-center justify-between gap-2 py-2">
                        <Link
                          to="/remediation/source"
                          className="truncate font-mono text-xs text-primary hover:underline"
                        >
                          {f!.file}:{f!.line}
                        </Link>
                        <span className="shrink-0 text-[11px] text-muted-foreground">Open in Source Explorer</span>
                      </li>
                    ))}
                  {analysis.data.dependencies.map((dep, i) => (
                    <li key={`dep-${i}`} className="flex items-center justify-between gap-2 py-2">
                      <span className="truncate font-mono text-xs text-foreground">{dep}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">Dependency</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <aside className="space-y-4">
              <section className="panel flex flex-col items-center gap-2 p-4 text-center">
                <h2 className="text-sm font-semibold">Confidence</h2>
                <ProgressRing value={analysis.data.confidence} tone="primary" size={88} />
                <p className="text-[11px] text-muted-foreground">Model confidence in this analysis</p>
              </section>
              <section className="panel space-y-2 p-4">
                <h2 className="text-sm font-semibold">Impact</h2>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Risk level</span>
                  <ToneBadge tone={riskTone[analysis.data.risk]}>{analysis.data.risk}</ToneBadge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Estimated cost</span>
                  <span className="font-mono">${analysis.data.estimatedCostUsd.toLocaleString()}</span>
                </div>
                <p className="pt-1 text-[11px] text-muted-foreground">{analysis.data.businessImpact}</p>
                <p className="text-[11px] text-muted-foreground">{analysis.data.technicalImpact}</p>
              </section>
            </aside>
          </div>
        )}
      </PageState>
    </div>
  );
}
