import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Drawer,
  FilterBar,
  PageState,
  RecommendationPanel,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { aiSeoAdvisorService, optimizationTaskService, seoIssueService } from "@/services/seo";
import type { AdvisorKind, AdvisorSuggestion, AiExplanation } from "@/services/seo/types";
import { advisorSuggestionsQuery, seoAuditPagesQuery, seoAuditsQuery } from "../queries";

const kindOptions: { value: AdvisorKind; label: string }[] = [
  { value: "title", label: "Title" },
  { value: "meta-description", label: "Meta description" },
  { value: "headings", label: "Heading" },
  { value: "faq", label: "FAQ" },
  { value: "structured-data", label: "Schema" },
  { value: "content", label: "Content" },
];

export function AdvisorPage() {
  const queryClient = useQueryClient();
  const auditsQuery = useQuery(seoAuditsQuery({ page: 1, pageSize: 1 }));
  const auditId = auditsQuery.data?.items[0]?.id ?? "";
  const pagesQuery = useQuery({ ...seoAuditPagesQuery(auditId, { page: 1, pageSize: 50 }), enabled: Boolean(auditId) });

  const [pageId, setPageId] = useState("");
  const [kinds, setKinds] = useState<AdvisorKind[]>(["title"]);
  const [keywords, setKeywords] = useState("");

  const [kindFilter, setKindFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [impactFilter, setImpactFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");

  const [explainOpen, setExplainOpen] = useState(false);
  const [explanation, setExplanation] = useState<AiExplanation | null>(null);

  const filters = useMemo(
    () => ({
      ...(kindFilter !== "all" ? { kind: kindFilter } : {}),
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      ...(impactFilter !== "all" ? { impact: impactFilter } : {}),
      ...(difficultyFilter !== "all" ? { difficulty: difficultyFilter } : {}),
    }),
    [kindFilter, statusFilter, impactFilter, difficultyFilter],
  );

  const suggestions = useQuery(advisorSuggestionsQuery({ page: 1, pageSize: 50, filters }));

  const sorted = useMemo(
    () => [...(suggestions.data?.items ?? [])].sort((a, b) => b.estimatedSeoGain - a.estimatedSeoGain),
    [suggestions.data],
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const generate = useMutation({
    mutationFn: () => aiSeoAdvisorService.generate({ pageId, kinds, keywords: keywords ? keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined }),
    onSuccess: (created) => {
      invalidate();
      toast.success(`Generated ${created.length} suggestion${created.length === 1 ? "" : "s"}`);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Generation failed"),
  });

  const accept = useMutation({
    mutationFn: (id: string) => aiSeoAdvisorService.accept(id),
    onSuccess: () => {
      invalidate();
      toast.success("Suggestion accepted");
    },
  });

  const reject = useMutation({
    mutationFn: (id: string) => aiSeoAdvisorService.reject(id),
    onSuccess: () => {
      invalidate();
      toast.success("Suggestion rejected");
    },
  });

  const explain = useMutation({
    mutationFn: (id: string) => aiSeoAdvisorService.explain(id),
    onSuccess: (data) => {
      setExplanation(data);
      setExplainOpen(true);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Explanation failed"),
  });

  const createTask = useMutation({
    mutationFn: async (suggestion: AdvisorSuggestion) => {
      const related = await queryClient.fetchQuery(
        seoIssueService.list ? { queryKey: ["seo", "advisor-task-lookup", suggestion.url], queryFn: () => seoIssueService.list({ page: 1, pageSize: 1, search: suggestion.url }) } : ({} as never),
      );
      const issueId = related?.items?.[0]?.id;
      if (!issueId) throw new Error("No related issue found to create a task from");
      return optimizationTaskService.createFromIssue(issueId, { title: suggestion.title, description: suggestion.rationale });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Developer task created");
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to create task"),
  });

  const toggleKind = (kind: AdvisorKind) => {
    setKinds((prev) => (prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]));
  };

  return (
    <ManagementLayout title="AI SEO Advisor" description="Generate and manage AI-authored optimization suggestions across titles, descriptions, headings, FAQs, schema and content.">
      <div className="panel space-y-3 p-4">
        <p className="text-sm font-semibold">Generate suggestions</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Select value={pageId} onValueChange={setPageId}>
            <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select a page" /></SelectTrigger>
            <SelectContent>
              {(pagesQuery.data?.items ?? []).map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.path}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Target keywords (comma separated)" className="h-9 text-xs" />
          <div className="col-span-2 flex flex-wrap gap-1.5">
            {kindOptions.map((k) => (
              <button
                key={k.value}
                type="button"
                onClick={() => toggleKind(k.value)}
                className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${kinds.includes(k.value) ? "border-ring/60 bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
        <Button size="sm" disabled={!pageId || kinds.length === 0 || generate.isPending} onClick={() => generate.mutate()}>
          Generate suggestions
        </Button>
      </div>

      <FilterBar
        items={[
          { id: "kind", label: "Kind", value: kindFilter, onChange: setKindFilter, options: kindOptions.map((k) => ({ label: k.label, value: k.value })) },
          { id: "status", label: "Status", value: statusFilter, onChange: setStatusFilter, options: [
            { label: "Suggested", value: "suggested" },
            { label: "Accepted", value: "accepted" },
            { label: "Rejected", value: "rejected" },
            { label: "Applied", value: "applied" },
          ] },
          { id: "impact", label: "Impact", value: impactFilter, onChange: setImpactFilter, options: [
            { label: "Critical", value: "critical" }, { label: "High", value: "high" }, { label: "Medium", value: "medium" }, { label: "Low", value: "low" },
          ] },
          { id: "difficulty", label: "Difficulty", value: difficultyFilter, onChange: setDifficultyFilter, options: [
            { label: "Trivial", value: "trivial" }, { label: "Easy", value: "easy" }, { label: "Moderate", value: "moderate" }, { label: "Hard", value: "hard" },
          ] },
        ]}
        onReset={() => { setKindFilter("all"); setStatusFilter("all"); setImpactFilter("all"); setDifficultyFilter("all"); }}
      />

      <PageState isLoading={suggestions.isLoading} isError={suggestions.isError} onRetry={() => suggestions.refetch()} isEmpty={sorted.length === 0}>
        <div className="grid gap-3 xl:grid-cols-2">
          {sorted.map((s) => (
            <RecommendationPanel
              key={s.id}
              suggestion={s}
              busy={accept.isPending || reject.isPending || createTask.isPending}
              onAccept={() => accept.mutate(s.id)}
              onReject={() => reject.mutate(s.id)}
              onExplain={() => explain.mutate(s.id)}
              onCreateTask={() => createTask.mutate(s)}
            />
          ))}
        </div>
      </PageState>

      <Drawer open={explainOpen} onOpenChange={setExplainOpen} title="AI explanation" description="Reasoning behind this recommendation">
        {explanation && (
          <div className="space-y-3 text-sm">
            <p>{explanation.summary}</p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {explanation.reasoning.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
