import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Archive,
  CalendarRange,
  CheckCircle2,
  Copy,
  Layers,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmationDialog } from "@/shared/components/confirmation-dialog";
import { usePlatformOptional } from "@/shared/contexts";
import { Permission } from "@/shared/enums";
import { CommentThread } from "@/shared/components/collaboration";
import { ExecutionTimeline } from "../components/timeline";
import { plansQuery, suitesQuery, environmentsQuery, browsersQuery, devicesQuery } from "../queries";
import type { TestPlan } from "@/services/automation/types";
import type { Comment } from "@/shared/types/domain";
import { relativeTime, titleCase } from "../lib/format";

const planSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  description: z.string().min(1, "Description is required"),
  milestone: z.string().min(1, "Milestone is required"),
  ownerName: z.string().min(1, "Owner is required"),
  environmentId: z.string().min(1, "Environment is required"),
  status: z.enum(["planned", "in-progress", "completed", "on-hold"]),
  startsAt: z.string().min(1, "Start date is required"),
  endsAt: z.string().min(1, "End date is required"),
  suiteIds: z.array(z.string()),
  browserIds: z.array(z.string()),
  deviceIds: z.array(z.string()),
});

type PlanFormValues = z.infer<typeof planSchema>;

const statusStyles: Record<TestPlan["status"], string> = {
  planned: "border-info/30 bg-info/12 text-info",
  "in-progress": "border-medium/40 bg-medium/12 text-medium",
  completed: "border-success/30 bg-success/12 text-success",
  "on-hold": "border-border bg-muted text-muted-foreground",
};

function PlanStatusBadge({ status }: { status: TestPlan["status"] }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${statusStyles[status]}`}
    >
      {titleCase(status)}
    </span>
  );
}

const PLANS_QUERY_KEY = ["automation", "plans"] as const;

export function TestPlansPage() {
  const platform = usePlatformOptional();
  const canDeletePlan = platform ? platform.can(Permission.ProjectDelete) : true;
  const qc = useQueryClient();
  const { data: plans, isPending, isError, refetch } = useQuery(plansQuery());
  const { data: suitesData } = useQuery(suitesQuery({ page: 1, pageSize: 100 }));
  const { data: environments } = useQuery(environmentsQuery());
  const { data: browsers } = useQuery(browsersQuery());
  const { data: devices } = useQuery(devicesQuery());

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "coverage" | "startsAt">("startsAt");
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<TestPlan | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<TestPlan | undefined>();
  const [comments, setComments] = useState<Record<string, Comment[]>>({});

  const filtered = useMemo(() => {
    let out = plans ?? [];
    const q = search.trim().toLowerCase();
    if (q) {
      out = out.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.milestone.toLowerCase().includes(q) ||
          p.ownerName.toLowerCase().includes(q),
      );
    }
    if (statusFilter !== "all") out = out.filter((p) => p.status === statusFilter);
    out = [...out].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "coverage") return b.coverage - a.coverage;
      return a.startsAt.localeCompare(b.startsAt);
    });
    return out;
  }, [plans, search, statusFilter, sortBy]);

  const selectedPlan = useMemo(
    () => plans?.find((p) => p.id === selectedId) ?? filtered[0],
    [plans, selectedId, filtered],
  );

  const suiteById = useMemo(
    () => new Map((suitesData?.items ?? []).map((s) => [s.id, s])),
    [suitesData],
  );
  const browserById = useMemo(() => new Map((browsers ?? []).map((b) => [b.id, b])), [browsers]);
  const deviceById = useMemo(() => new Map((devices ?? []).map((d) => [d.id, d])), [devices]);
  const environmentById = useMemo(
    () => new Map((environments ?? []).map((e) => [e.id, e])),
    [environments],
  );

  // TODO: Replace optimistic cache writes with real ASP.NET Core endpoints
  // (POST/PUT/DELETE /api/automation/plans) once the backend contract lands.
  const upsertPlanCache = (plan: TestPlan, mode: "create" | "update") => {
    qc.setQueryData<TestPlan[]>(PLANS_QUERY_KEY, (prev = []) =>
      mode === "create" ? [plan, ...prev] : prev.map((p) => (p.id === plan.id ? plan : p)),
    );
  };

  const removePlanCache = (id: string) => {
    qc.setQueryData<TestPlan[]>(PLANS_QUERY_KEY, (prev = []) => prev.filter((p) => p.id !== id));
  };

  const duplicatePlan = (plan: TestPlan) => {
    const copy: TestPlan = { ...plan, id: `plan-${Date.now()}`, name: `${plan.name} (copy)` };
    upsertPlanCache(copy, "create");
    toast.success(`${plan.name} duplicated`);
  };

  const archivePlan = (plan: TestPlan) => {
    upsertPlanCache({ ...plan, status: "on-hold" }, "update");
    toast.success(`${plan.name} put on hold`);
  };

  const approvePlan = (plan: TestPlan) => {
    upsertPlanCache({ ...plan, status: "in-progress" }, "update");
    toast.success(`${plan.name} approved and moved to in-progress`);
  };

  const timelineEvents = (plan: TestPlan) => [
    {
      id: `${plan.id}-created`,
      state: "queued" as const,
      label: "Plan created",
      detail: `Owned by ${plan.ownerName}`,
      at: plan.startsAt,
    },
    {
      id: `${plan.id}-status`,
      state:
        plan.status === "completed"
          ? ("completed" as const)
          : plan.status === "on-hold"
            ? ("cancelled" as const)
            : ("running" as const),
      label: `Status: ${titleCase(plan.status)}`,
      detail: `Coverage at ${plan.coverage}%`,
      at: plan.endsAt,
    },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="space-y-4">
        <PageHeader
          title="Test Plans"
          description="Group suites into release plans with entry and exit criteria."
          actions={
            <Button
              size="sm"
              onClick={() => {
                setEditingPlan(undefined);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-3.5" /> New plan
            </Button>
          }
        />

        <div className="flex flex-wrap gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plans, milestones, owners…"
            className="h-9 flex-1"
            aria-label="Search test plans"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[130px] text-xs" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(["planned", "in-progress", "completed", "on-hold"] as const).map((s) => (
                <SelectItem key={s} value={s}>
                  {titleCase(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
            <SelectTrigger className="h-9 w-[130px] text-xs" aria-label="Sort plans">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="startsAt">By start date</SelectItem>
              <SelectItem value="name">By name</SelectItem>
              <SelectItem value="coverage">By coverage</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="panel overflow-hidden">
          {isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : isPending ? (
            <LoadingRows rows={5} columns={2} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No test plans match these filters"
              description="Clear the filters or create a new release plan."
              action={
                <Button size="sm" onClick={() => setDialogOpen(true)}>
                  <Plus className="size-3.5" /> New plan
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((plan) => (
                <li key={plan.id}>
                  <button
                    onClick={() => setSelectedId(plan.id)}
                    aria-label={`View plan ${plan.name}`}
                    className={`flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors hover:bg-accent/40 ${
                      selectedPlan?.id === plan.id ? "bg-accent/60" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">{plan.name}</span>
                      <PlanStatusBadge status={plan.status} />
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{plan.milestone}</p>
                    <div className="flex items-center gap-2">
                      <Progress value={plan.coverage} className="h-1.5 flex-1" />
                      <span className="font-mono text-[10px] text-muted-foreground">{plan.coverage}%</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {!selectedPlan ? (
          <div className="panel">
            <EmptyState
              title="Select a plan"
              description="Choose a test plan from the list to view its details."
              icon={<Layers className="size-5" />}
            />
          </div>
        ) : (
          <>
            <div className="panel space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">{selectedPlan.name}</h2>
                    <PlanStatusBadge status={selectedPlan.status} />
                  </div>
                  <p className="mt-1 max-w-xl text-sm text-muted-foreground">{selectedPlan.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedPlan.status === "planned" && (
                    <Button size="sm" variant="outline" onClick={() => approvePlan(selectedPlan)}>
                      <CheckCircle2 className="size-3.5" /> Approve
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8" aria-label="Plan actions">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingPlan(selectedPlan);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="size-3.5" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => duplicatePlan(selectedPlan)}>
                        <Copy className="size-3.5" /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => archivePlan(selectedPlan)}>
                        <Archive className="size-3.5" /> Put on hold
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-critical focus:text-critical"
                        disabled={!canDeletePlan}
                        onClick={() => setDeleteTarget(selectedPlan)}
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Milestone</p>
                  <p className="mt-1 text-sm font-medium text-foreground">{selectedPlan.milestone}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Owner</p>
                  <p className="mt-1 text-sm font-medium text-foreground">{selectedPlan.ownerName}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Window</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-medium text-foreground">
                    <CalendarRange className="size-3.5 text-muted-foreground" />
                    {new Date(selectedPlan.startsAt).toLocaleDateString()} →{" "}
                    {new Date(selectedPlan.endsAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Environment</p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {environmentById.get(selectedPlan.environmentId)?.name ?? selectedPlan.environmentId}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Coverage</p>
                  <span className="font-mono text-xs tabular-nums">{selectedPlan.coverage}%</span>
                </div>
                <Progress value={selectedPlan.coverage} className="mt-1.5 h-2" />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                    Suites ({selectedPlan.suiteIds.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPlan.suiteIds.length === 0 && (
                      <span className="text-xs text-muted-foreground">No suites attached</span>
                    )}
                    {selectedPlan.suiteIds.map((id) => (
                      <Badge key={id} variant="outline" className="text-[10px]">
                        {suiteById.get(id)?.name ?? id}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                    Browsers ({selectedPlan.browserIds.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPlan.browserIds.length === 0 && (
                      <span className="text-xs text-muted-foreground">None selected</span>
                    )}
                    {selectedPlan.browserIds.map((id) => (
                      <Badge key={id} variant="outline" className="text-[10px]">
                        {browserById.get(id)?.label ?? id}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                    Devices ({selectedPlan.deviceIds.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPlan.deviceIds.length === 0 && (
                      <span className="text-xs text-muted-foreground">None selected</span>
                    )}
                    {selectedPlan.deviceIds.map((id) => (
                      <Badge key={id} variant="outline" className="text-[10px]">
                        {deviceById.get(id)?.name ?? id}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Entry criteria
                  </p>
                  <ul className="mt-1.5 list-inside list-disc space-y-1 text-xs text-muted-foreground">
                    <li>All linked suites pass a smoke run</li>
                    <li>Environment {environmentById.get(selectedPlan.environmentId)?.name ?? ""} is healthy</li>
                    <li>Coverage target of 80% reached</li>
                  </ul>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Exit criteria
                  </p>
                  <ul className="mt-1.5 list-inside list-disc space-y-1 text-xs text-muted-foreground">
                    <li>No open critical or high defects</li>
                    <li>Coverage sustained at {selectedPlan.coverage}% or higher</li>
                    <li>Sign-off from {selectedPlan.ownerName}</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="panel p-5">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Activity timeline</h3>
                <ExecutionTimeline events={timelineEvents(selectedPlan)} />
              </div>
              <div className="panel p-5">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Comments</h3>
                <CommentThread
                  comments={comments[selectedPlan.id] ?? []}
                  currentUserName="Omar Haddad"
                  onSubmit={(body) => {
                    // TODO: persist via ASP.NET Core comments endpoint once available.
                    const comment: Comment = {
                      id: `comment-${Date.now()}`,
                      entityType: "test-plan",
                      entityId: selectedPlan.id,
                      authorId: "current-user",
                      authorName: "Omar Haddad",
                      body,
                      mentions: [],
                      attachmentIds: [],
                      resolved: false,
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    } as unknown as Comment;
                    setComments((prev) => ({
                      ...prev,
                      [selectedPlan.id]: [...(prev[selectedPlan.id] ?? []), comment],
                    }));
                  }}
                  onResolve={(id, resolved) =>
                    setComments((prev) => ({
                      ...prev,
                      [selectedPlan.id]: (prev[selectedPlan.id] ?? []).map((c) =>
                        c.id === id ? { ...c, resolved } : c,
                      ),
                    }))
                  }
                />
              </div>
            </div>
          </>
        )}
      </div>

      <PlanDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        plan={editingPlan}
        suites={suitesData?.items ?? []}
        environments={environments ?? []}
        browsers={browsers ?? []}
        devices={devices ?? []}
        onSaved={(plan, mode) => {
          upsertPlanCache(plan, mode);
          setSelectedId(plan.id);
        }}
      />

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(undefined)}
        title="Delete test plan"
        description={`This will permanently remove "${deleteTarget?.name}". This action cannot be undone.`}
        confirmLabel="Delete plan"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          removePlanCache(deleteTarget.id);
          toast.success(`${deleteTarget.name} deleted`);
          if (selectedId === deleteTarget.id) setSelectedId(undefined);
          setDeleteTarget(undefined);
        }}
      />
    </div>
  );
}

function PlanDialog({
  open,
  onOpenChange,
  plan,
  suites,
  environments,
  browsers,
  devices,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan?: TestPlan;
  suites: { id: string; name: string }[];
  environments: { id: string; name: string }[];
  browsers: { id: string; label: string }[];
  devices: { id: string; name: string }[];
  onSaved: (plan: TestPlan, mode: "create" | "update") => void;
}) {
  const form = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    values: {
      name: plan?.name ?? "",
      description: plan?.description ?? "",
      milestone: plan?.milestone ?? "",
      ownerName: plan?.ownerName ?? "Omar Haddad",
      environmentId: plan?.environmentId ?? environments[0]?.id ?? "",
      status: plan?.status ?? "planned",
      startsAt: plan?.startsAt?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
      endsAt: plan?.endsAt?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
      suiteIds: plan?.suiteIds ?? [],
      browserIds: plan?.browserIds ?? [],
      deviceIds: plan?.deviceIds ?? [],
    },
  });

  const submit = form.handleSubmit((values) => {
    const savedPlan: TestPlan = {
      id: plan?.id ?? `plan-${Date.now()}`,
      name: values.name,
      description: values.description,
      milestone: values.milestone,
      ownerName: values.ownerName,
      environmentId: values.environmentId,
      status: values.status,
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: new Date(values.endsAt).toISOString(),
      suiteIds: values.suiteIds,
      browserIds: values.browserIds,
      deviceIds: values.deviceIds,
      coverage: plan?.coverage ?? 0,
    };
    onSaved(savedPlan, plan ? "update" : "create");
    toast.success(plan ? "Test plan updated" : "Test plan created");
    onOpenChange(false);
    form.reset();
  });

  const toggleInList = (field: "suiteIds" | "browserIds" | "deviceIds", id: string) => {
    const current = form.getValues(field);
    form.setValue(
      field,
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id],
      { shouldDirty: true },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{plan ? "Edit test plan" : "New test plan"}</DialogTitle>
          <DialogDescription>
            Group suites, browsers and devices behind entry and exit criteria for a release.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="plan-name">Name</Label>
            <Input id="plan-name" {...form.register("name")} placeholder="Release 4.2 regression" />
            {form.formState.errors.name && (
              <p className="text-xs text-critical">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-desc">Description</Label>
            <Textarea id="plan-desc" rows={2} {...form.register("description")} />
            {form.formState.errors.description && (
              <p className="text-xs text-critical">{form.formState.errors.description.message}</p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="plan-milestone">Milestone</Label>
              <Input id="plan-milestone" {...form.register("milestone")} placeholder="v4.2.0" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-owner">Owner</Label>
              <Input id="plan-owner" {...form.register("ownerName")} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="plan-start">Starts</Label>
              <Input id="plan-start" type="date" {...form.register("startsAt")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-end">Ends</Label>
              <Input id="plan-end" type="date" {...form.register("endsAt")} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(v) => form.setValue("status", v as PlanFormValues["status"], { shouldDirty: true })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["planned", "in-progress", "completed", "on-hold"] as const).map((s) => (
                    <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Environment</Label>
              <Select
                value={form.watch("environmentId")}
                onValueChange={(v) => form.setValue("environmentId", v, { shouldDirty: true })}
              >
                <SelectTrigger><SelectValue placeholder="Select environment" /></SelectTrigger>
                <SelectContent>
                  {environments.map((e) => (
                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Suites</Label>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-border p-2">
              {suites.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggleInList("suiteIds", s.id)}
                  aria-pressed={form.watch("suiteIds").includes(s.id)}
                  className={`rounded border px-2 py-0.5 text-xs transition-colors ${
                    form.watch("suiteIds").includes(s.id)
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Browsers</Label>
              <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-border p-2">
                {browsers.map((b) => (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => toggleInList("browserIds", b.id)}
                    aria-pressed={form.watch("browserIds").includes(b.id)}
                    className={`rounded border px-2 py-0.5 text-xs transition-colors ${
                      form.watch("browserIds").includes(b.id)
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Devices</Label>
              <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-border p-2">
                {devices.map((d) => (
                  <button
                    type="button"
                    key={d.id}
                    onClick={() => toggleInList("deviceIds", d.id)}
                    aria-pressed={form.watch("deviceIds").includes(d.id)}
                    className={`rounded border px-2 py-0.5 text-xs transition-colors ${
                      form.watch("deviceIds").includes(d.id)
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              {plan ? "Save changes" : "Create plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
