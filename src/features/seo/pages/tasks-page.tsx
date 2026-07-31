import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImportIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ManagementLayout } from "@/shared/layouts";
import {
  ActionButton,
  ConfirmationDialog,
  DataGrid,
  FilterBar,
  InspectorPanel,
  PageState,
  PriorityBadge,
  PropertyPanel,
  SearchBar,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
} from "@/shared/components";
import type { DataGridColumn } from "@/shared/components";
import { TaskBoard } from "@/shared/components/seo";
import { optimizationTaskService } from "@/services/seo";
import type { OptimizationTask, TaskStatus } from "@/services/seo/types";
import type { QueryParams } from "@/shared/types";
import { relativeTime } from "@/shared/utils/format";
import {
  optimizationBoardQuery,
  optimizationTasksQuery,
  seoIssuesQuery,
} from "../queries";

const statusLabel: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "To do",
  "in-progress": "In progress",
  "in-review": "In review",
  done: "Done",
  blocked: "Blocked",
};

const statusOptions = Object.entries(statusLabel).map(([value, label]) => ({ value, label }));
const priorityOptions = ["critical", "high", "medium", "low"].map((v) => ({ label: v, value: v }));
const categoryOptions = [
  "technical",
  "content",
  "performance",
  "accessibility",
  "schema",
  "indexability",
  "crawlability",
  "linking",
  "media",
  "ai-readiness",
  "visibility",
].map((v) => ({ label: v, value: v }));
const difficultyOptions = ["trivial", "easy", "moderate", "hard"].map((v) => ({ label: v, value: v }));
const impactOptions = ["critical", "high", "medium", "low"].map((v) => ({ label: v, value: v }));

export function TasksPage() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  const [tab, setTab] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [businessImpact, setBusinessImpact] = useState("all");
  const [selectedTask, setSelectedTask] = useState<OptimizationTask | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [pendingStatus, setPendingStatus] = useState<TaskStatus | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importSelected, setImportSelected] = useState<string[]>([]);
  const [ownerName, setOwnerName] = useState("");
  const [progressDraft, setProgressDraft] = useState<number | null>(null);
  const [estimateDraft, setEstimateDraft] = useState<number | null>(null);

  const params: QueryParams = useMemo(
    () => ({
      page,
      pageSize: 10,
      search: search || undefined,
      filters: {
        status: status === "all" ? undefined : status,
        priority: priority === "all" ? undefined : priority,
        category: category === "all" ? undefined : category,
        difficulty: difficulty === "all" ? undefined : difficulty,
        businessImpact: businessImpact === "all" ? undefined : businessImpact,
      },
    }),
    [page, search, status, priority, category, difficulty, businessImpact],
  );

  const board = useQuery({ ...optimizationBoardQuery(), enabled: tab === "board" });
  const list = useQuery({ ...optimizationTasksQuery(params), enabled: tab === "list" });
  const findings = useQuery({ ...seoIssuesQuery({ pageSize: 200, filters: { status: "open" } }), enabled: importOpen });

  const advance = useMutation({
    mutationFn: ({ task, next }: { task: OptimizationTask; next: TaskStatus }) =>
      optimizationTaskService.setStatus(task.id, next),
    onSuccess: () => {
      invalidate();
      toast.success("Task advanced");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to advance task"),
  });

  const setStatusMutation = useMutation({
    mutationFn: ({ id, next, note }: { id: string; next: TaskStatus; note?: string }) =>
      optimizationTaskService.setStatus(id, next, note),
    onSuccess: (task) => {
      invalidate();
      setSelectedTask(task);
      setPendingStatus(null);
      setStatusNote("");
      toast.success("Status updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to update status"),
  });

  const assign = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      optimizationTaskService.assign(id, name.toLowerCase().replace(/\s+/g, "-"), name),
    onSuccess: (task) => {
      invalidate();
      setSelectedTask(task);
      toast.success("Owner assigned");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to assign owner"),
  });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<OptimizationTask> }) =>
      optimizationTaskService.update(id, patch),
    onSuccess: (task) => {
      invalidate();
      setSelectedTask(task);
      toast.success("Task updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to update task"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => optimizationTaskService.remove(id),
    onSuccess: () => {
      invalidate();
      setSelectedTask(null);
      setDeleteOpen(false);
      toast.success("Task deleted");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to delete task"),
  });

  const createFromIssue = useMutation({
    mutationFn: (issueId: string) => optimizationTaskService.createFromIssue(issueId),
  });

  const importFindings = async () => {
    try {
      await Promise.all(importSelected.map((id) => createFromIssue.mutateAsync(id)));
      invalidate();
      toast.success(`Imported ${importSelected.length} task${importSelected.length === 1 ? "" : "s"}`);
      setImportSelected([]);
      setImportOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to import findings");
    }
  };

  const columns: DataGridColumn<OptimizationTask>[] = [
    { id: "title", header: "Task", cell: (t) => <span className="text-sm font-medium">{t.title}</span> },
    { id: "priority", header: "Priority", cell: (t) => <PriorityBadge priority={t.priority} /> },
    { id: "category", header: "Category", cell: (t) => <span className="text-xs capitalize">{t.category}</span> },
    { id: "status", header: "Status", cell: (t) => <ToneBadge tone="info">{statusLabel[t.status]}</ToneBadge> },
    { id: "businessImpact", header: "Business impact", cell: (t) => <span className="text-xs capitalize">{t.businessImpact}</span> },
    { id: "difficulty", header: "Difficulty", cell: (t) => <span className="text-xs capitalize">{t.difficulty}</span> },
    { id: "owner", header: "Owner", cell: (t) => <span className="text-xs">{t.ownerName ?? t.suggestedOwner}</span> },
    { id: "progress", header: "Progress", cell: (t) => <span className="font-mono text-xs">{t.progress}%</span> },
  ];

  const openDetail = (task: OptimizationTask) => {
    setSelectedTask(task);
    setOwnerName(task.ownerName ?? "");
    setProgressDraft(task.progress);
    setEstimateDraft(task.estimatedHours);
  };

  return (
    <ManagementLayout
      title="Optimization Tasks"
      description="Actionable work items generated from SEO findings — triage, assign and track them to resolution."
      actions={
        <Button size="sm" onClick={() => setImportOpen(true)}>
          <ImportIcon className="size-3.5" /> Import findings as tasks
        </Button>
      }
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as "board" | "list")}>
        <TabsList>
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="list">List</TabsTrigger>
        </TabsList>

        <TabsContent value="board" className="mt-4">
          <PageState
            isLoading={board.isLoading}
            isError={board.isError}
            error={board.error}
            onRetry={() => board.refetch()}
            isEmpty={!board.data || board.data.every((c) => c.tasks.length === 0)}
            emptyTitle="No optimization tasks yet"
            emptyDescription="Import unresolved findings to generate your first tasks."
          >
            {board.data && (
              <TaskBoard
                columns={board.data}
                onOpen={openDetail}
                onAdvance={(task, next) => advance.mutate({ task, next })}
              />
            )}
          </PageState>
        </TabsContent>

        <TabsContent value="list" className="mt-4">
          <DataGrid
            columns={columns}
            rows={list.data?.items}
            rowKey={(t) => t.id}
            isLoading={list.isLoading}
            isError={list.isError}
            onRetry={() => list.refetch()}
            emptyTitle="No tasks match these filters"
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            searchPlaceholder="Search tasks…"
            toolbar={
              <FilterBar
                items={[
                  { id: "status", label: "Status", value: status, options: statusOptions, onChange: (v) => { setStatus(v); setPage(1); } },
                  { id: "priority", label: "Priority", value: priority, options: priorityOptions, onChange: (v) => { setPriority(v); setPage(1); } },
                  { id: "category", label: "Category", value: category, options: categoryOptions, onChange: (v) => { setCategory(v); setPage(1); } },
                  { id: "difficulty", label: "Difficulty", value: difficulty, options: difficultyOptions, onChange: (v) => { setDifficulty(v); setPage(1); } },
                  { id: "businessImpact", label: "Impact", value: businessImpact, options: impactOptions, onChange: (v) => { setBusinessImpact(v); setPage(1); } },
                ]}
                onReset={() => {
                  setStatus("all");
                  setPriority("all");
                  setCategory("all");
                  setDifficulty("all");
                  setBusinessImpact("all");
                  setPage(1);
                }}
              />
            }
            onRowClick={openDetail}
            page={page}
            pageSize={params.pageSize}
            total={list.data?.total}
            onPageChange={setPage}
          />
        </TabsContent>
      </Tabs>

      {selectedTask && (
        <Dialog open={Boolean(selectedTask)} onOpenChange={(open) => !open && setSelectedTask(null)}>
          <DialogContent className="max-w-2xl p-0">
            <InspectorPanel
              title={selectedTask.title}
              subtitle={selectedTask.description}
              onClose={() => setSelectedTask(null)}
              actions={
                <ActionButton
                  size="sm"
                  variant="destructive"
                  onAction={() => setDeleteOpen(true)}
                >
                  <Trash2 className="size-3.5" /> Delete
                </ActionButton>
              }
              className="max-h-[85vh] border-0"
            >
              <div className="space-y-5">
                <PropertyPanel
                  columns={2}
                  rows={[
                    { label: "Priority", value: <PriorityBadge priority={selectedTask.priority} /> },
                    { label: "Business impact", value: selectedTask.businessImpact },
                    { label: "SEO impact", value: `${selectedTask.seoImpact} pts` },
                    { label: "Estimated hours", value: `${selectedTask.estimatedHours}h` },
                    { label: "Difficulty", value: selectedTask.difficulty },
                    { label: "Suggested owner", value: selectedTask.suggestedOwner },
                    { label: "Owner", value: selectedTask.ownerName ?? "Unassigned" },
                    { label: "Progress", value: `${selectedTask.progress}%` },
                    { label: "Category", value: selectedTask.category },
                    { label: "Status", value: statusLabel[selectedTask.status] },
                  ]}
                />

                <div className="flex flex-wrap gap-1.5">
                  {selectedTask.labels.map((label) => (
                    <ToneBadge key={label} tone="muted">{label}</ToneBadge>
                  ))}
                  {selectedTask.issueIds.map((id) => (
                    <ToneBadge key={id} tone="info">{id}</ToneBadge>
                  ))}
                </div>

                <section className="space-y-2 rounded-lg border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Assign owner</p>
                  <div className="flex gap-2">
                    <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Owner name" className="h-9" />
                    <Button
                      size="sm"
                      disabled={!ownerName || assign.isPending}
                      onClick={() => assign.mutate({ id: selectedTask.id, name: ownerName })}
                    >
                      Assign
                    </Button>
                  </div>
                </section>

                <section className="space-y-2 rounded-lg border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Change status</p>
                  <div className="flex flex-wrap gap-2">
                    <Select value={pendingStatus ?? selectedTask.status} onValueChange={(v) => setPendingStatus(v as TaskStatus)}>
                      <SelectTrigger className="h-9 w-[150px] text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {statusOptions.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Note (optional)"
                      className="h-9 flex-1"
                    />
                    <Button
                      size="sm"
                      disabled={!pendingStatus || pendingStatus === selectedTask.status || setStatusMutation.isPending}
                      onClick={() => pendingStatus && setStatusMutation.mutate({ id: selectedTask.id, next: pendingStatus, note: statusNote || undefined })}
                    >
                      Update
                    </Button>
                  </div>
                </section>

                <section className="space-y-2 rounded-lg border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Progress &amp; estimate</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Label className="text-xs">Progress %</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={progressDraft ?? selectedTask.progress}
                      onChange={(e) => setProgressDraft(Number(e.target.value))}
                      className="h-9 w-24"
                    />
                    <Label className="text-xs">Est. hours</Label>
                    <Input
                      type="number"
                      min={0}
                      value={estimateDraft ?? selectedTask.estimatedHours}
                      onChange={(e) => setEstimateDraft(Number(e.target.value))}
                      className="h-9 w-24"
                    />
                    <Button
                      size="sm"
                      disabled={update.isPending}
                      onClick={() =>
                        update.mutate({
                          id: selectedTask.id,
                          patch: {
                            progress: progressDraft ?? selectedTask.progress,
                            estimatedHours: estimateDraft ?? selectedTask.estimatedHours,
                          },
                        })
                      }
                    >
                      Save
                    </Button>
                  </div>
                </section>

                <section className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">History</p>
                  <ul className="space-y-2 border-l border-border pl-3">
                    {selectedTask.history.map((event) => (
                      <li key={event.id} className="text-xs">
                        <p className="font-medium">
                          {event.actor} · {event.action}
                          {event.from && event.to ? ` (${event.from} → ${event.to})` : ""}
                        </p>
                        {event.note && <p className="text-muted-foreground">{event.note}</p>}
                        <p className="font-mono text-[10px] text-muted-foreground">{relativeTime(event.at)}</p>
                      </li>
                    ))}
                    {selectedTask.history.length === 0 && (
                      <li className="text-xs text-muted-foreground">No history recorded yet.</li>
                    )}
                  </ul>
                </section>
              </div>
            </InspectorPanel>
          </DialogContent>
        </Dialog>
      )}

      <ConfirmationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete task"
        description="This permanently removes the optimization task. This action cannot be undone."
        destructive
        confirmLabel="Delete"
        onConfirm={() => { if (selectedTask) remove.mutate(selectedTask.id); }}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Import findings as tasks</DialogTitle>
            <DialogDescription>Select unresolved findings to convert into optimization tasks.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] space-y-1.5 overflow-y-auto">
            {findings.isLoading && <p className="text-sm text-muted-foreground">Loading findings…</p>}
            {findings.data?.items.length === 0 && (
              <p className="text-sm text-muted-foreground">No unresolved findings available to import.</p>
            )}
            {findings.data?.items.map((issue) => (
              <label key={issue.id} className="flex items-center gap-2 rounded-md border border-border px-2.5 py-2 text-sm">
                <Checkbox
                  checked={importSelected.includes(issue.id)}
                  onCheckedChange={(checked) =>
                    setImportSelected((prev) => (checked ? [...prev, issue.id] : prev.filter((id) => id !== issue.id)))
                  }
                />
                <span className="min-w-0 flex-1 truncate">{issue.title}</span>
                <ToneBadge tone="muted" className="capitalize">{issue.severity}</ToneBadge>
              </label>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button disabled={importSelected.length === 0} onClick={importFindings}>
              <Plus className="size-3.5" /> Import {importSelected.length || ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ManagementLayout>
  );
}
