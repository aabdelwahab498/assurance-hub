import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlarmClock, Check, Lightbulb, X } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState, ErrorState, SkeletonLoader, InspectorPanel } from "@/shared/components";
import { suggestionsQuery } from "../queries";
import { aiTestGeneratorService } from "@/services/automation";
import type { AiSuggestion } from "@/services/automation/types";
import { titleCase } from "../lib/format";

const IMPACT_ORDER: Record<AiSuggestion["impact"], number> = { high: 3, medium: 2, low: 1 };

export function SuggestionsPage() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(suggestionsQuery());
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [impact, setImpact] = useState("all");
  const [sortBy, setSortBy] = useState<"confidence" | "impact">("impact");
  const [snoozed, setSnoozed] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => {
    let items = (data ?? []).filter((s) => !snoozed[s.id]);
    const q = search.trim().toLowerCase();
    if (q) items = items.filter((s) => `${s.title} ${s.detail} ${s.affected.join(" ")}`.toLowerCase().includes(q));
    if (kind !== "all") items = items.filter((s) => s.kind === kind);
    if (impact !== "all") items = items.filter((s) => s.impact === impact);
    return [...items].sort((a, b) =>
      sortBy === "confidence" ? b.confidence - a.confidence : IMPACT_ORDER[b.impact] - IMPACT_ORDER[a.impact],
    );
  }, [data, search, kind, impact, sortBy, snoozed]);

  const active = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  const mutateCache = (id: string, fn: (items: AiSuggestion[]) => AiSuggestion[]) => {
    qc.setQueryData(suggestionsQuery().queryKey, (prev: AiSuggestion[] | undefined) => (prev ? fn(prev) : prev));
    void id;
  };

  const accept = async (s: AiSuggestion) => {
    mutateCache(s.id, (items) => items.filter((i) => i.id !== s.id));
    try {
      await aiTestGeneratorService.acceptSuggestion(s.id);
      toast.success(`Applied: ${s.title}`);
    } catch {
      toast.error("Could not apply suggestion");
      refetch();
    }
  };

  const dismiss = async (s: AiSuggestion) => {
    mutateCache(s.id, (items) => items.filter((i) => i.id !== s.id));
    try {
      await aiTestGeneratorService.dismissSuggestion(s.id);
      toast.success("Suggestion dismissed");
    } catch {
      toast.error("Could not dismiss suggestion");
      refetch();
    }
  };

  const snooze = (s: AiSuggestion) => {
    setSnoozed((prev) => ({ ...prev, [s.id]: true }));
    toast.success("Snoozed for 7 days", {
      action: { label: "Undo", onClick: () => setSnoozed((prev) => ({ ...prev, [s.id]: false })) },
    });
  };

  const bulkApply = async () => {
    const targets = filtered.filter((s) => selected.includes(s.id));
    mutateCache("", (items) => items.filter((i) => !selected.includes(i.id)));
    await Promise.all(targets.map((t) => aiTestGeneratorService.acceptSuggestion(t.id)));
    toast.success(`${targets.length} suggestions applied`);
    setSelected([]);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="AI Suggestions" description="Coverage gaps, flaky test remediation and selector healing proposals." />

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search suggestions, affected tests…"
          className="h-9 w-64 text-xs"
          aria-label="Search suggestions"
        />
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger className="h-9 w-[170px] text-xs" aria-label="Filter by kind">
            <SelectValue placeholder="Kind" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All kinds</SelectItem>
            {["missing-test", "duplicate-test", "flaky-test", "slow-test", "unused-test", "optimization"].map((k) => (
              <SelectItem key={k} value={k}>
                {titleCase(k)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={impact} onValueChange={setImpact}>
          <SelectTrigger className="h-9 w-[140px] text-xs" aria-label="Filter by impact">
            <SelectValue placeholder="Impact" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All impact</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as "confidence" | "impact")}>
          <SelectTrigger className="h-9 w-[160px] text-xs" aria-label="Sort suggestions">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="impact">Sort by impact</SelectItem>
            <SelectItem value="confidence">Sort by confidence</SelectItem>
          </SelectContent>
        </Select>
        {selected.length > 0 && (
          <Button size="sm" className="h-9" onClick={bulkApply} aria-label={`Apply ${selected.length} selected suggestions`}>
            Apply {selected.length} selected
          </Button>
        )}
      </div>

      {isPending ? (
        <SkeletonLoader rows={5} columns={4} />
      ) : isError ? (
        <ErrorState description="Suggestions could not be loaded." onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Lightbulb className="size-5" />} title="No suggestions match" description="Clear filters or check back after the next analysis pass." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div className="space-y-2">
            {filtered.map((s) => (
              <div
                key={s.id}
                role="button"
                tabIndex={0}
                aria-label={`View ${s.title}`}
                onClick={() => setSelectedId(s.id)}
                onKeyDown={(e) => e.key === "Enter" && setSelectedId(s.id)}
                className={`cursor-pointer rounded-md border p-3 transition-colors ${
                  active?.id === s.id ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.title}`}
                    checked={selected.includes(s.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      setSelected((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)))
                    }
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">{s.title}</p>
                      <Badge variant="outline" className="capitalize">
                        {s.kind.replace("-", " ")}
                      </Badge>
                      <Badge variant={s.impact === "high" ? "destructive" : s.impact === "medium" ? "secondary" : "outline"} className="capitalize">
                        {s.impact} impact
                      </Badge>
                      <span className="font-mono text-[10px] text-muted-foreground">{Math.round(s.confidence * 100)}%</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{s.detail}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <Button size="icon" variant="outline" className="size-7" aria-label={`Accept ${s.title}`} onClick={() => accept(s)}>
                      <Check className="size-3.5" />
                    </Button>
                    <Button size="icon" variant="outline" className="size-7" aria-label={`Snooze ${s.title}`} onClick={() => snooze(s)}>
                      <AlarmClock className="size-3.5" />
                    </Button>
                    <Button size="icon" variant="outline" className="size-7 text-critical" aria-label={`Dismiss ${s.title}`} onClick={() => dismiss(s)}>
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {active && (
            <InspectorPanel title={active.title} subtitle={titleCase(active.kind)}>
              <div className="space-y-4">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Rationale</p>
                  <p className="mt-1 text-sm text-foreground">{active.detail}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Recommendation</p>
                  <p className="mt-1 text-sm text-foreground">{active.recommendation}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Affected tests</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {active.affected.map((a) => (
                      <span key={a} className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
                {active.estimatedSavingSeconds !== undefined && (
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Estimated saving</p>
                    <p className="mt-1 text-sm text-foreground">{Math.round(active.estimatedSavingSeconds / 60)} min per run</p>
                  </div>
                )}
                <div className="flex gap-2 border-t border-border pt-3">
                  <Button size="sm" onClick={() => accept(active)}>
                    <Check className="size-3.5" /> Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => snooze(active)}>
                    <AlarmClock className="size-3.5" /> Snooze
                  </Button>
                  <Button size="sm" variant="outline" className="text-critical" onClick={() => dismiss(active)}>
                    <X className="size-3.5" /> Dismiss
                  </Button>
                </div>
              </div>
            </InspectorPanel>
          )}
        </div>
      )}
    </div>
  );
}
