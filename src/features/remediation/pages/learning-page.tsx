import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, ExternalLink, Sparkles, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CodeViewer, Drawer, PageHeader, PageState, ToneBadge } from "@/shared/components";
import { formatDate, titleCase } from "@/shared/utils/format";
import { learningService } from "@/services/remediation";
import type { LearningEntry } from "@/services/remediation/types";
import { learningQuery } from "../queries";

const kindLabels: Record<LearningEntry["kind"], string> = {
  "fixed-issue": "Fixed issue",
  lesson: "Lesson",
  "best-practice": "Best practice",
  knowledge: "Knowledge",
  "ai-recommendation": "AI recommendation",
};

function guessLanguage(entry: LearningEntry) {
  const tag = entry.tags.find((t) => /react|aspnet|python|flutter|docker|k8s|sql|typescript/i.test(t));
  if (!tag) return "typescript";
  const lower = tag.toLowerCase();
  if (lower.includes("aspnet")) return "csharp";
  if (lower.includes("python")) return "python";
  if (lower.includes("flutter")) return "dart";
  if (lower.includes("docker") || lower.includes("k8s")) return "yaml";
  return "typescript";
}

function insecureSample(entry: LearningEntry) {
  return `// ${entry.category} — before\nfunction handle(input) {\n  // no boundary validation applied\n  return process(input);\n}`;
}

function secureSample(entry: LearningEntry) {
  return `// ${entry.category} — after\nfunction handle(input) {\n  const safe = schema.parse(input); // validated at the boundary\n  return process(safe);\n}`;
}

function checklistFor(entry: LearningEntry) {
  return [
    `Validate ${entry.category.toLowerCase()} input at the request boundary`,
    "Add a negative-path regression test",
    "Re-run verification for the affected suite",
    "Document the takeaway in the runbook",
  ];
}

function referencesFor(entry: LearningEntry) {
  return [
    { label: `OWASP guidance — ${entry.category}`, href: "https://owasp.org/" },
    { label: `Internal knowledge base — ${entry.category}`, href: "#" },
  ];
}

function LearningDetailDrawer({
  entry,
  open,
  onOpenChange,
  onRate,
}: {
  entry: LearningEntry | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRate: (id: string, usefulness: number) => void;
}) {
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={entry?.title ?? "Lesson"}
      description={entry?.summary}
      width={620}
      footer={
        entry && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {entry.usefulness}% of engineers found this useful
            </span>
            <Button size="sm" variant="outline" onClick={() => onRate(entry.id, Math.min(100, entry.usefulness + 1))}>
              <ThumbsUp className="size-3.5" /> Mark useful
            </Button>
          </div>
        )
      }
    >
      {entry && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            <ToneBadge tone="muted">{kindLabels[entry.kind]}</ToneBadge>
            <ToneBadge tone="muted">{entry.category}</ToneBadge>
            {entry.tags.map((t) => (
              <ToneBadge key={t} tone="muted">
                {t}
              </ToneBadge>
            ))}
          </div>

          <div className="space-y-1.5 text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
            {entry.body}
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">Insecure vs. secure sample</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-critical">Before</p>
                <CodeViewer value={insecureSample(entry)} language={guessLanguage(entry)} readOnly rows={7} />
              </div>
              <div>
                <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-success">After</p>
                <CodeViewer value={secureSample(entry)} language={guessLanguage(entry)} readOnly rows={7} />
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">Checklist</p>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {checklistFor(entry).map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 size-3 shrink-0 text-primary" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-foreground">References</p>
            <ul className="space-y-1.5 text-xs">
              {referencesFor(entry).map((ref) => (
                <li key={ref.label}>
                  <a
                    href={ref.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary hover:underline"
                  >
                    <ExternalLink className="size-3" /> {ref.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] text-muted-foreground">
            By {entry.author} · {formatDate(entry.createdAt)}
          </p>
        </div>
      )}
    </Drawer>
  );
}

export function LearningPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [kind, setKind] = useState("all");
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const qc = useQueryClient();

  const params = { search: search || undefined, pageSize: 60, filters: { category, kind } };
  const query = useQuery(learningQuery(params));
  const items = query.data?.items ?? [];

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))).sort(),
    [items],
  );

  const selected = items.find((i) => i.id === selectedId);

  const rate = async (id: string, usefulness: number) => {
    const key = learningQuery(params).queryKey;
    const previous = qc.getQueryData<typeof query.data>(key);
    if (previous) {
      qc.setQueryData(key, {
        ...previous,
        items: previous.items.map((i) => (i.id === id ? { ...i, usefulness } : i)),
      });
    }
    try {
      const updated = await learningService.rate(id, usefulness);
      qc.setQueryData(key, (current: typeof query.data) =>
        current ? { ...current, items: current.items.map((i) => (i.id === id ? updated : i)) } : current,
      );
      toast.success("Rating saved", { description: `Marked "${updated.title}" as useful.` });
    } catch (error) {
      if (previous) qc.setQueryData(key, previous);
      toast.error(error instanceof Error ? error.message : "Failed to save rating");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Learning Center"
        description="Secure-coding lessons, fixed issues and AI recommendations distilled from every remediation."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search lessons…"
          aria-label="Search lessons"
          className="h-9 w-[240px] text-sm"
        />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-9 w-[170px] text-xs">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger className="h-9 w-[170px] text-xs">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {Object.entries(kindLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <PageState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={items.length === 0}
        emptyTitle="No lessons match these filters"
        emptyDescription="Adjust the search or filters to find secure-coding lessons."
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((entry) => (
            <button
              key={entry.id}
              onClick={() => setSelectedId(entry.id)}
              className="panel flex flex-col gap-3 p-4 text-left transition-colors hover:border-ring/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
                  <BookOpen className="size-4" />
                </div>
                <ToneBadge tone="muted">{kindLabels[entry.kind]}</ToneBadge>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-foreground">{entry.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{entry.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <ToneBadge tone="muted">{entry.category}</ToneBadge>
                {entry.tags.slice(0, 2).map((t) => (
                  <ToneBadge key={t} tone="muted">
                    {t}
                  </ToneBadge>
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                <span>{titleCase(entry.author)}</span>
                <span className="inline-flex items-center gap-1">
                  <ThumbsUp className="size-3" /> {entry.usefulness}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </PageState>

      <LearningDetailDrawer
        entry={selected}
        open={Boolean(selectedId)}
        onOpenChange={(open) => !open && setSelectedId(undefined)}
        onRate={rate}
      />
    </div>
  );
}
