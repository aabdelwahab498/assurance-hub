import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MonitoringLayout } from "@/shared/layouts";
import { ActionButton, PageState, ToneBadge } from "@/shared/components";
import { SeoScoreGauge, scoreTone } from "@/shared/components/seo";
import { aiSeoAdvisorService, optimizationTaskService } from "@/services/seo";
import type { AiReadinessSignal } from "@/services/seo/types";
import { aiReadinessQuery, seoIssuesQuery } from "../queries";

const dimensionLabel: Record<AiReadinessSignal["dimension"], string> = {
  "structured-content": "Structured content",
  "entity-consistency": "Entity consistency",
  "semantic-organization": "Semantic organization",
  "schema-coverage": "Schema coverage",
  "heading-clarity": "Clear headings",
  "knowledge-organization": "Knowledge organization",
  "content-clarity": "Content clarity",
};

export function AiReadinessPage() {
  const readinessQuery = useQuery(aiReadinessQuery());
  const issuesQuery = useQuery(seoIssuesQuery({ page: 1, pageSize: 50, filters: { category: "ai-readiness" } }));
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const data = readinessQuery.data;

  return (
    <MonitoringLayout
      title="AI Search Readiness"
      description="How well this site's content is structured for AI-driven search, assistants and answer engines to parse and cite."
      actions={
        <Button variant="outline" size="sm" onClick={() => { readinessQuery.refetch(); issuesQuery.refetch(); }}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
    >
      <PageState isLoading={readinessQuery.isLoading} isError={readinessQuery.isError} onRetry={() => readinessQuery.refetch()} isEmpty={!data}>
        {data && (
          <div className="space-y-4">
            <div className="panel flex items-start gap-3 border-[var(--chart-4)]/40 bg-[var(--chart-4)]/5 p-4">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--chart-4)]" />
              <p className="text-xs text-muted-foreground">
                {data.disclaimer || "These are readiness indicators based on structural and content signals — not a guarantee of ranking or visibility in any AI-powered search experience. AI systems weigh many external factors this report cannot observe."}
              </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
              <div className="panel flex flex-col items-center justify-center gap-2 p-5">
                <SeoScoreGauge score={data.overall} label="Overall AI readiness" size={168} />
                <p className="text-center text-xs text-muted-foreground">
                  Evaluated across {data.evaluatedPages} page{data.evaluatedPages === 1 ? "" : "s"}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {data.signals.map((signal) => (
                  <div key={signal.id} className="rounded-lg border border-border p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-muted-foreground">{dimensionLabel[signal.dimension]}</p>
                        <p className="mt-0.5 truncate text-sm font-medium">{signal.label}</p>
                      </div>
                      <ToneBadge tone={scoreTone(signal.score)} className="shrink-0">{signal.score}</ToneBadge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="text-[10px] capitalize">{signal.status}</Badge>
                      <Badge variant="outline" className="text-[10px]">Weight {Math.round(signal.weight * 100)}%</Badge>
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      <p className="text-[11px] text-muted-foreground"><span className="font-medium text-foreground">Evidence:</span> {signal.observation}</p>
                      <p className="text-[11px] text-muted-foreground"><span className="font-medium text-foreground">Recommendation:</span> {signal.guidance}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <ActionButton
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px]"
                        onAction={async () => {
                          const related = issuesQuery.data?.items.find((i) => i.category === "ai-readiness" && i.title.toLowerCase().includes(signal.label.toLowerCase().split(" ")[0]));
                          const fallback = issuesQuery.data?.items.find((i) => i.category === "ai-readiness");
                          const target = related ?? fallback;
                          if (!target) {
                            toast.info("No linked finding available yet — this signal is informational only.");
                            return;
                          }
                          await optimizationTaskService.createFromIssue(target.id, { title: `Improve ${signal.label}` });
                          invalidate();
                        }}
                        successMessage="Optimization task created"
                      >
                        Create task
                      </ActionButton>
                      <ActionButton
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-[11px]"
                        onAction={async () => {
                          const explanation = await aiSeoAdvisorService.explain(signal.id);
                          toast.info(explanation.summary, {
                            description: explanation.reasoning.join(" "),
                          });
                        }}
                        successMessage="AI explanation generated"
                      >
                        Generate AI explanation
                      </ActionButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </PageState>
    </MonitoringLayout>
  );
}
