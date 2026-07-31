import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Loader2, Sparkles, Wand2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState, ErrorState, ConfirmationDialog } from "@/shared/components";
import { suitesQuery } from "../queries";
import { aiTestGeneratorService } from "@/services/automation";
import type {
  AiGenerationKind,
  AiGenerationRequest,
  AiGenerationSource,
  GeneratedTestCase,
  RunnerEngine,
} from "@/services/automation/types";
import { PriorityPill } from "../components/pills";
import { titleCase } from "../lib/format";

const SOURCES: AiGenerationSource[] = [
  "repository",
  "swagger",
  "openapi",
  "url",
  "existing-ui",
  "user-story",
  "requirement",
];
const KINDS: AiGenerationKind[] = ["smoke", "regression", "negative", "edge-case", "accessibility", "performance"];
const RUNNERS: RunnerEngine[] = ["playwright", "selenium", "cypress", "appium", "k6", "jmeter", "postman", "newman"];

const schema = z.object({
  source: z.enum(["repository", "swagger", "openapi", "url", "existing-ui", "user-story", "requirement"]),
  input: z.string().min(10, "Provide at least 10 characters of context"),
  kinds: z.array(z.enum(["smoke", "regression", "negative", "edge-case", "accessibility", "performance"])).min(1, "Select at least one generation kind"),
  targetSuiteId: z.string().optional(),
  runner: z.enum(["playwright", "selenium", "cypress", "appium", "k6", "jmeter", "postman", "newman"]),
  maxCases: z.coerce.number().int().min(1).max(30),
});
type FormValues = z.infer<typeof schema>;

const STAGES = ["Queued", "Analysing", "Drafting", "Ready"] as const;

export function AiGeneratorPage() {
  const qc = useQueryClient();
  const { data: suites } = useQuery(suitesQuery({ page: 1, pageSize: 100 }));
  const [stage, setStage] = useState<number>(-1);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [decisions, setDecisions] = useState<Record<string, "accepted" | "rejected">>({});
  const [confirmBulk, setConfirmBulk] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      source: "requirement",
      input: "",
      kinds: ["smoke"],
      targetSuiteId: undefined,
      runner: "playwright",
      maxCases: 8,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      setStage(0);
      const timers = [200, 500, 400];
      for (const ms of timers) {
        await new Promise((r) => setTimeout(r, ms));
        setStage((s) => s + 1);
      }
      const result = await aiTestGeneratorService.generate(values as AiGenerationRequest);
      setStage(3);
      return result;
    },
    onSuccess: () => {
      setDecisions({});
      toast.success("Generation complete");
    },
    onError: (e: unknown) => {
      setStage(-1);
      toast.error(e instanceof Error ? e.message : "Generation failed");
    },
  });

  const result = mutation.data;
  const cases = result?.cases ?? [];
  const acceptedIds = cases.filter((c) => decisions[c.id] !== "rejected").map((c) => c.id);

  const bulkAccept = async () => {
    if (!result) return;
    const suiteId = form.getValues("targetSuiteId") ?? suites?.items[0]?.id;
    if (!suiteId) {
      toast.error("Select a target suite first");
      return;
    }
    const { imported } = await aiTestGeneratorService.importCases(result.id, acceptedIds, suiteId);
    toast.success(`${imported} test case${imported === 1 ? "" : "s"} imported into the suite`);
    qc.invalidateQueries({ queryKey: ["automation", "cases"] });
    qc.invalidateQueries({ queryKey: ["automation", "suites"] });
    setConfirmBulk(false);
  };

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Test Generator"
        description="Generate test cases from requirements, URLs, specs or existing UI with AI-assisted drafting."
      />

      <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
        <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-border bg-card p-4">
          <div className="space-y-1.5">
            <Label htmlFor="source">Source type</Label>
            <Select value={form.watch("source")} onValueChange={(v) => form.setValue("source", v as AiGenerationSource, { shouldDirty: true })}>
              <SelectTrigger id="source" className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOURCES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {titleCase(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="input">Input text or URL</Label>
            <Textarea
              id="input"
              rows={6}
              placeholder="Paste a requirement, user story, OpenAPI spec snippet or a URL…"
              {...form.register("input")}
            />
            {form.formState.errors.input && (
              <p className="text-xs text-critical">{form.formState.errors.input.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Generation kinds</Label>
            <div className="flex flex-wrap gap-1.5">
              {KINDS.map((k) => {
                const selected = form.watch("kinds").includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Toggle ${titleCase(k)} generation kind`}
                    onClick={() => {
                      const current = form.getValues("kinds");
                      form.setValue(
                        "kinds",
                        selected ? current.filter((x) => x !== k) : [...current, k],
                        { shouldDirty: true, shouldValidate: true },
                      );
                    }}
                    className={`rounded-md border px-2 py-1 text-xs capitalize transition-colors ${
                      selected ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {titleCase(k)}
                  </button>
                );
              })}
            </div>
            {form.formState.errors.kinds && (
              <p className="text-xs text-critical">{form.formState.errors.kinds.message as string}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="targetSuite">Target suite</Label>
            <Select
              value={form.watch("targetSuiteId") ?? "none"}
              onValueChange={(v) => form.setValue("targetSuiteId", v === "none" ? undefined : v, { shouldDirty: true })}
            >
              <SelectTrigger id="targetSuite" className="h-9 text-xs">
                <SelectValue placeholder="Choose a suite" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No suite selected</SelectItem>
                {suites?.items.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="runner">Runner</Label>
              <Select value={form.watch("runner")} onValueChange={(v) => form.setValue("runner", v as RunnerEngine, { shouldDirty: true })}>
                <SelectTrigger id="runner" className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RUNNERS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {titleCase(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxCases">Max cases</Label>
              <Input id="maxCases" type="number" min={1} max={30} {...form.register("maxCases")} />
            </div>
          </div>

          <Button type="submit" size="sm" className="w-full" disabled={mutation.isPending} aria-busy={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
            Generate test cases
          </Button>

          {stage >= 0 && (
            <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3">
              <Progress value={((stage + 1) / STAGES.length) * 100} className="h-1.5" />
              <div className="flex flex-wrap gap-2 text-[11px]">
                {STAGES.map((label, i) => (
                  <span
                    key={label}
                    className={`rounded px-1.5 py-0.5 font-mono uppercase tracking-wide ${
                      i <= stage ? "bg-primary/10 text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </form>

        <div className="min-h-[420px] rounded-lg border border-border bg-card">
          {mutation.isError ? (
            <ErrorState description="The generator could not complete this request." onRetry={() => mutation.mutate(form.getValues())} />
          ) : mutation.isPending && stage < 3 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <Loader2 className="size-6 animate-spin text-primary" />
              <p className="text-sm font-medium">{STAGES[stage] ?? "Queued"}…</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                The model is analysing your input and drafting candidate test cases.
              </p>
            </div>
          ) : !result ? (
            <EmptyState
              icon={<Sparkles className="size-5" />}
              title="Generate your first batch of AI test cases"
              description="Describe a requirement, paste a spec or drop in a URL on the left, choose the kinds of coverage you need, then run the generator. Results appear here with confidence scores and rationale for review."
            />
          ) : (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-border p-3">
                <div>
                  <p className="text-sm font-semibold">{cases.length} generated cases</p>
                  <p className="text-xs text-muted-foreground">
                    Estimated coverage delta +{result.coverageDelta.toFixed(1)}% · model {result.model}
                  </p>
                </div>
                <Button size="sm" onClick={() => setConfirmBulk(true)} disabled={acceptedIds.length === 0}>
                  Accept {acceptedIds.length} into suite
                </Button>
              </div>
              <div className="flex-1 space-y-2 overflow-auto p-3">
                {cases.map((c) => (
                  <GeneratedCaseRow
                    key={c.id}
                    testCase={c}
                    expanded={!!expanded[c.id]}
                    decision={decisions[c.id]}
                    onToggleExpand={() => setExpanded((e) => ({ ...e, [c.id]: !e[c.id] }))}
                    onDecide={(d) => setDecisions((prev) => ({ ...prev, [c.id]: d }))}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={confirmBulk}
        onOpenChange={setConfirmBulk}
        title="Accept generated cases into suite"
        description={`${acceptedIds.length} case(s) will be imported into the selected suite. Rejected cases are discarded.`}
        confirmLabel="Accept & import"
        onConfirm={bulkAccept}
      />
    </div>
  );
}

function GeneratedCaseRow({
  testCase,
  expanded,
  decision,
  onToggleExpand,
  onDecide,
}: {
  testCase: GeneratedTestCase;
  expanded: boolean;
  decision?: "accepted" | "rejected";
  onToggleExpand: () => void;
  onDecide: (d: "accepted" | "rejected") => void;
}) {
  return (
    <div className={`rounded-md border p-3 transition-colors ${decision === "rejected" ? "border-border bg-muted/30 opacity-60" : "border-border bg-background"}`}>
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label={expanded ? "Collapse steps" : "Expand steps"}
          onClick={onToggleExpand}
          className="mt-0.5 shrink-0 text-muted-foreground hover:text-foreground"
        >
          {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium">{testCase.title}</p>
            <PriorityPill priority={testCase.priority} />
            <Badge variant="outline" className="capitalize">
              {testCase.kind.replace("-", " ")}
            </Badge>
            <span className="font-mono text-[10px] text-muted-foreground">{Math.round(testCase.confidence * 100)}% confidence</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{testCase.rationale}</p>
          {expanded && (
            <ol className="mt-2 space-y-1 border-l border-border pl-3">
              {testCase.steps.map((s, i) => (
                <li key={i} className="text-xs text-muted-foreground">
                  <span className="font-mono text-[10px] uppercase text-foreground">{s.action}</span> — {s.description}
                  {s.expectedResult && <span className="block text-[11px] text-muted-foreground/80">Expect: {s.expectedResult}</span>}
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Button
            size="sm"
            variant={decision === "accepted" ? "default" : "outline"}
            className="h-7 text-xs"
            aria-label={`Accept ${testCase.title}`}
            onClick={() => onDecide("accepted")}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant={decision === "rejected" ? "destructive" : "outline"}
            className="h-7 text-xs"
            aria-label={`Reject ${testCase.title}`}
            onClick={() => onDecide("rejected")}
          >
            Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
