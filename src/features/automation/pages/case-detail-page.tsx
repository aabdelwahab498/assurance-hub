import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { ErrorState, LoadingRows } from "@/components/common/data-states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PriorityPill, ResultPill } from "../components/pills";
import { ExecutionTimeline } from "../components/timeline";
import { caseQuery, runsQuery, artifactsQuery } from "../queries";
import { testCaseService } from "@/services/automation";
import type { TestStep, TestCase, ExecutionTimelineEvent } from "@/services/automation/types";
import { formatDateTime, formatSeconds, relativeTime, titleCase } from "../lib/format";

interface Comment {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export function CaseDetailPage({ caseId }: { caseId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: testCase, isPending, isError, refetch } = useQuery(caseQuery(caseId));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [comments, setComments] = useState<Comment[]>([
    // TODO: back with GET /api/automation/cases/{id}/comments once ASP.NET Core endpoint exists.
    { id: "c1", author: "Priya Shah", message: "Reworked the assertions after the login redesign.", createdAt: new Date(Date.now() - 3600_000 * 20).toISOString() },
  ]);
  const [commentDraft, setCommentDraft] = useState("");

  const runsParams = useMemo(
    () => ({ page: 1, pageSize: 5, sortBy: "startedAt", sortDir: "desc" as const, filters: { environmentId: "all" } }),
    [],
  );
  const { data: runsData } = useQuery(runsQuery(runsParams));
  const artifactParams = useMemo(
    () => ({ page: 1, pageSize: 10, search: testCase?.key ?? "" }),
    [testCase?.key],
  );
  const { data: artifactsData } = useQuery({ ...artifactsQuery(artifactParams), enabled: !!testCase });

  const setCase = (patch: Partial<TestCase>) => {
    qc.setQueryData<TestCase>(caseQuery(caseId).queryKey, (prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const persistSteps = async (steps: TestStep[]) => {
    setCase({ steps });
    await testCaseService.update(caseId, { steps });
    qc.invalidateQueries({ queryKey: ["automation", "case", caseId] });
  };

  const addStep = () => {
    if (!testCase) return;
    const step: TestStep = {
      id: `step-${Date.now()}`,
      order: testCase.steps.length + 1,
      action: "click",
      description: "New step",
      screenshot: false,
      retry: 0,
      timeoutMs: 5000,
      delayMs: 0,
      assertions: [],
      variables: {},
      conditions: [],
    };
    persistSteps([...testCase.steps, step]);
    toast.success("Step added");
  };

  const updateStep = (id: string, patch: Partial<TestStep>) => {
    if (!testCase) return;
    persistSteps(testCase.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeStep = (id: string) => {
    if (!testCase) return;
    persistSteps(testCase.steps.filter((s) => s.id !== id).map((s, i) => ({ ...s, order: i + 1 })));
    toast.success("Step removed");
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    if (!testCase) return;
    const target = index + dir;
    if (target < 0 || target >= testCase.steps.length) return;
    const steps = [...testCase.steps];
    [steps[index], steps[target]] = [steps[target], steps[index]];
    persistSteps(steps.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const runNow = () => {
    toast.success(`${testCase?.key} queued for execution`);
  };

  const duplicate = async () => {
    await testCaseService.duplicate(caseId);
    toast.success("Test case duplicated");
  };

  const archiveCase = () => {
    setCase({ status: "archived" });
    toast.success("Test case archived");
  };

  const deleteCase = async () => {
    await testCaseService.remove([caseId]);
    toast.success("Test case deleted");
    setConfirmDelete(false);
    navigate({ to: "/automation/cases" });
  };

  const addComment = () => {
    if (!commentDraft.trim()) return;
    setComments((prev) => [
      { id: `c-${Date.now()}`, author: "You", message: commentDraft.trim(), createdAt: new Date().toISOString() },
      ...prev,
    ]);
    setCommentDraft("");
    toast.success("Comment added");
  };

  if (isError) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/automation/cases" })}>
          <ArrowLeft className="size-3.5" /> Back to test cases
        </Button>
        <ErrorState onRetry={() => refetch()} description="Could not load this test case." />
      </div>
    );
  }

  if (isPending || !testCase) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/automation/cases" })}>
          <ArrowLeft className="size-3.5" /> Back to test cases
        </Button>
        <LoadingRows rows={8} columns={4} />
      </div>
    );
  }

  const activity: ExecutionTimelineEvent[] = [
    { id: "a1", state: "completed", label: "Case created", at: testCase.createdAt },
    { id: "a2", state: "completed", label: "Last updated", at: testCase.updatedAt, detail: `by ${testCase.owner}` },
  ];

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate({ to: "/automation/cases" })}>
        <ArrowLeft className="size-3.5" /> Back to test cases
      </Button>

      <PageHeader
        title={testCase.title}
        description={testCase.description}
        meta={
          <>
            <span className="font-mono text-xs text-muted-foreground">{testCase.key}</span>
            <Badge variant="outline" className="capitalize">{testCase.status}</Badge>
            <PriorityPill priority={testCase.priority} />
            <ResultPill status={testCase.lastResult} />
          </>
        }
        actions={
          <>
            <Button size="sm" onClick={runNow}>
              <Play className="size-3.5" /> Run now
            </Button>
            <Button size="sm" variant="outline" onClick={duplicate}>
              <Copy className="size-3.5" /> Duplicate
            </Button>
            <Button size="sm" variant="outline" onClick={archiveCase} disabled={testCase.status === "archived"}>
              <Archive className="size-3.5" /> Archive
            </Button>
            <Button size="sm" variant="outline" className="text-critical" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="size-3.5" /> Delete
            </Button>
          </>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="steps">Steps ({testCase.steps.length})</TabsTrigger>
          <TabsTrigger value="history">Execution history</TabsTrigger>
          <TabsTrigger value="artifacts">Attachments</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="comments">Comments ({comments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="panel grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Module" value={testCase.module} />
            <Field label="Feature" value={testCase.feature} />
            <Field label="Category" value={testCase.category} />
            <Field label="Owner" value={testCase.owner} />
            <Field label="Automation status" value={titleCase(testCase.automationStatus)} />
            <Field label="Runner" value={titleCase(testCase.runner)} />
            <Field label="Estimated duration" value={formatSeconds(testCase.estimatedDurationSeconds)} />
            <Field label="Updated" value={relativeTime(testCase.updatedAt)} />
            <Field label="Flaky" value={testCase.flaky ? "Yes" : "No"} />
          </div>
          <div className="panel p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {testCase.tags.map((t) => (
                <Badge key={t} variant="outline">{t}</Badge>
              ))}
            </div>
          </div>
          <div className="panel grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preconditions</p>
              <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                {testCase.preconditions.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Expected results</p>
              <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                {testCase.expectedResults.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="steps" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={addStep}>
              <Plus className="size-3.5" /> Add step
            </Button>
          </div>
          {testCase.steps.length === 0 ? (
            <div className="panel px-6 py-12 text-center text-sm text-muted-foreground">
              No steps yet. Add the first step to start authoring this case.
            </div>
          ) : (
            <div className="space-y-2">
              {testCase.steps.map((step, index) => (
                <div key={step.id} className="panel flex items-start gap-3 p-3">
                  <div className="flex flex-col items-center gap-1 pt-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      aria-label="Move step up"
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <span className="font-mono text-xs text-muted-foreground">{index + 1}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      aria-label="Move step down"
                      disabled={index === testCase.steps.length - 1}
                      onClick={() => moveStep(index, 1)}
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[10px] uppercase">{step.action.replace(/-/g, " ")}</Badge>
                      {step.disabled && <Badge variant="outline">Disabled</Badge>}
                    </div>
                    <Input
                      value={step.description}
                      onChange={(e) => updateStep(step.id, { description: e.target.value })}
                      aria-label={`Step ${index + 1} description`}
                      className="h-8 text-sm"
                    />
                    {step.expectedResult && (
                      <p className="text-xs text-muted-foreground">Expects: {step.expectedResult}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-critical"
                    aria-label={`Remove step ${index + 1}`}
                    onClick={() => removeStep(step.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          {!runsData?.items.length ? (
            <div className="panel px-6 py-12 text-center text-sm text-muted-foreground">
              No execution history is available for this case yet.
            </div>
          ) : (
            <div className="panel divide-y divide-border">
              {runsData.items.slice(0, 5).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">Run #{r.number} · {r.suiteName}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(r.startedAt)} · {formatSeconds(r.durationMs / 1000)}</p>
                  </div>
                  <ResultPill status={r.totals.failed > 0 ? "failed" : "passed"} />
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="artifacts" className="mt-4 space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Attachments</p>
            {testCase.attachments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attachments on this case.</p>
            ) : (
              <div className="panel divide-y divide-border">
                {testCase.attachments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 text-sm">
                    <span className="truncate">{a.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{a.contentType}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Run artifacts</p>
            {!artifactsData?.items.length ? (
              <p className="text-sm text-muted-foreground">No run artifacts reference this case key yet.</p>
            ) : (
              <div className="panel divide-y divide-border">
                {artifactsData.items.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 text-sm">
                    <span className="truncate">{a.name}</span>
                    <Badge variant="outline" className="capitalize">{a.kind.replace("-", " ")}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <div className="panel p-4">
            <ExecutionTimeline events={activity} />
          </div>
        </TabsContent>

        <TabsContent value="comments" className="mt-4 space-y-3">
          <div className="panel space-y-2 p-3">
            <Label htmlFor="comment-draft" className="text-xs text-muted-foreground">Add a comment</Label>
            <Textarea
              id="comment-draft"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Share context on this case…"
              rows={3}
            />
            <div className="flex justify-end">
              <Button size="sm" onClick={addComment} disabled={!commentDraft.trim()}>
                Post comment
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            {comments.map((c) => (
              <div key={c.id} className="panel p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{c.author}</span>
                  <span className="text-xs text-muted-foreground">{relativeTime(c.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{c.message}</p>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this test case?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-critical text-critical-foreground hover:bg-critical/90" onClick={deleteCase}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}
