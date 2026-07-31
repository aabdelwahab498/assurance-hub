import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Rows3, SplitSquareHorizontal, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DiffViewer, PageHeader, PageState, RiskBadge, ToneBadge } from "@/shared/components";
import { fixWorkspaceService } from "@/services/remediation";
import type { FixDiff, FixOption, FixProposal } from "@/services/remediation/types";
import { fixDiffQuery, fixProposalQuery } from "../queries";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";

function toDiffLines(diff: FixDiff) {
  return diff.unified.map((l) => ({
    line: `${l.oldLine ?? l.newLine ?? ""}  ${l.text}`,
    change: l.type === "context" ? ("unchanged" as const) : (l.type as "added" | "removed"),
  }));
}

export function DiffPage() {
  const selected = useSelectedFinding();
  const client = useQueryClient();
  const proposal = useQuery(fixProposalQuery(selected.findingId));
  const [optionId, setOptionId] = useState<string | undefined>();
  const [mode, setMode] = useState<"unified" | "split">("unified");

  useEffect(() => {
    if (proposal.data && !optionId) {
      setOptionId(proposal.data.selectedOptionId ?? proposal.data.options[0]?.id);
    }
  }, [proposal.data, optionId]);

  const diff = useQuery(fixDiffQuery(selected.findingId, optionId));

  const options: FixOption[] = proposal.data?.options ?? [];
  const currentOption = options.find((o) => o.id === optionId);

  const decide = async (decision: "accept" | "reject") => {
    if (!selected.findingId) return;
    try {
      const updated = await fixWorkspaceService.decide(selected.findingId, decision);
      client.setQueryData(fixProposalQuery(selected.findingId).queryKey, updated);
      toast.success(decision === "accept" ? "Fix accepted" : "Fix rejected");
    } catch {
      toast.error(`Could not ${decision} the fix`);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Diff Viewer"
        description="Compare proposed fix options against the current source and accept or reject the change."
        actions={<FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />}
      />

      <PageState
        isLoading={selected.isLoading || proposal.isLoading}
        isError={selected.isError || proposal.isError}
        onRetry={() => {
          selected.refetch();
          proposal.refetch();
        }}
        isEmpty={!selected.findingId}
        emptyTitle="No finding selected"
        emptyDescription="Pick a finding above to review its fix diff."
      >
        {proposal.data && (
          <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="space-y-2">
              <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Fix options
              </h2>
              {options.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setOptionId(option.id)}
                  className={cn(
                    "block w-full rounded-md border p-2.5 text-left transition-colors",
                    option.id === optionId
                      ? "border-primary/50 bg-primary/10"
                      : "border-border hover:bg-accent/50",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-medium">{option.title}</p>
                    {option.recommended && (
                      <span className="shrink-0 rounded-md border border-success/30 bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-success">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{option.approach}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <RiskBadge risk={option.risk} />
                    <span className="font-mono text-[10px] text-muted-foreground">{option.confidence}% confidence</span>
                  </div>
                </button>
              ))}
            </aside>

            <div className="min-w-0 space-y-4">
              {currentOption && (
                <section className="panel p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold">{currentOption.title}</h2>
                      <p className="mt-1 text-xs text-muted-foreground">{currentOption.approach}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={mode === "unified" ? "default" : "outline"}
                        onClick={() => setMode("unified")}
                      >
                        <Rows3 className="size-3.5" /> Unified
                      </Button>
                      <Button
                        size="sm"
                        variant={mode === "split" ? "default" : "outline"}
                        onClick={() => setMode("split")}
                      >
                        <SplitSquareHorizontal className="size-3.5" /> Split
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                    <span className="text-success">+{diff.data?.additions ?? 0} additions</span>
                    <span className="text-critical">−{diff.data?.deletions ?? 0} deletions</span>
                    <span className="text-muted-foreground">{diff.data?.file}</span>
                    <ToneBadge tone="info">{proposal.data.status}</ToneBadge>
                  </div>

                  <ul className="mt-3 grid gap-1 sm:grid-cols-2">
                    <li className="text-[11px] text-success">Pros</li>
                    {currentOption.pros.map((p, i) => (
                      <li key={i} className="col-start-1 text-[11px] text-muted-foreground">
                        + {p}
                      </li>
                    ))}
                    <li className="col-start-2 row-start-1 text-[11px] text-critical">Cons</li>
                    {currentOption.cons.map((c, i) => (
                      <li key={i} className="col-start-2 text-[11px] text-muted-foreground">
                        − {c}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-semibold">Diff</h2>
                <PageState isLoading={diff.isLoading} isError={diff.isError} onRetry={() => diff.refetch()}>
                  {diff.data &&
                    (mode === "unified" ? (
                      <DiffViewer lines={toDiffLines(diff.data)} />
                    ) : (
                      <div className="grid gap-3 lg:grid-cols-2">
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Before
                          </p>
                          <pre className="overflow-auto rounded-lg border border-border bg-critical/5 p-3 font-mono text-[11.5px] leading-relaxed text-foreground">
                            {diff.data.before}
                          </pre>
                        </div>
                        <div>
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            After
                          </p>
                          <pre className="overflow-auto rounded-lg border border-border bg-success/5 p-3 font-mono text-[11.5px] leading-relaxed text-foreground">
                            {diff.data.after}
                          </pre>
                        </div>
                      </div>
                    ))}
                </PageState>
              </section>

              <section className="panel flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="text-xs text-muted-foreground">
                  {proposal.data.whySafer}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="outline" onClick={() => decide("reject")}>
                    <ThumbsDown className="size-3.5" /> Reject
                  </Button>
                  <Button size="sm" onClick={() => decide("accept")}>
                    <ThumbsUp className="size-3.5" /> Accept
                  </Button>
                  {proposal.data.status === "accepted" && (
                    <span className="flex items-center gap-1 text-[11px] text-success">
                      <Check className="size-3" /> Accepted
                    </span>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </PageState>
    </div>
  );
}
