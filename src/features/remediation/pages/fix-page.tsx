import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Pencil,
  Save,
  ShieldAlert,
  Sparkles,
  Wand2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import {
  Drawer,
  DiffViewer,
  PageState,
  PropertyPanel,
  RiskBadge,
  SeverityBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
} from "@/shared/components";
import { approvalStatusTone, riskTone } from "@/shared/utils/mappings";
import { relativeTime, titleCase } from "@/shared/utils/format";
import { fixWorkspaceService } from "@/services/remediation";
import type { FixOption, FixProposal } from "@/services/remediation/types";
import { fixProposalQuery } from "../queries";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";

function toDiffLines(option: FixOption) {
  return option.diff.unified.map((l) => ({
    line: l.text,
    change: l.type === "context" ? ("unchanged" as const) : (l.type as "added" | "removed"),
  }));
}

function OptionCard({
  option,
  selected,
  onSelect,
}: {
  option: FixOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full rounded-lg border p-3 text-left transition-colors",
        selected ? "border-primary bg-primary/5" : "border-border hover:bg-accent/40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold">{option.title}</p>
        {option.recommended && (
          <ToneBadge tone="success" className="shrink-0">
            <Sparkles className="size-3" /> Recommended
          </ToneBadge>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{option.approach}</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Confidence</span>
          <span className="font-medium tabular-nums">{option.confidence}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Risk</span>
          <RiskBadge risk={option.risk} />
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="size-3 text-muted-foreground" />
          <span>{option.estimatedMinutes}m effort</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Tests affected</span>
          <span className="font-medium">{option.diff.additions + option.diff.deletions}</span>
        </div>
      </div>
    </button>
  );
}

function FixWorkspaceBody({ findingId }: { findingId: string }) {
  const client = useQueryClient();
  const query = useQuery(fixProposalQuery(findingId));
  const [modifyOpen, setModifyOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [draftCode, setDraftCode] = useState("");

  const generate = useMutation({
    mutationFn: () => fixWorkspaceService.generate(findingId),
    onSuccess: (data) => {
      client.setQueryData(fixProposalQuery(findingId).queryKey, data);
      toast.success("Fix proposal generated");
    },
    onError: () => toast.error("Could not generate a fix proposal"),
  });

  const selectOption = useMutation({
    mutationFn: (optionId: string) => fixWorkspaceService.selectOption(findingId, optionId),
    onMutate: async (optionId) => {
      const prev = client.getQueryData<FixProposal>(fixProposalQuery(findingId).queryKey);
      client.setQueryData(fixProposalQuery(findingId).queryKey, (p: FixProposal | undefined) =>
        p ? { ...p, selectedOptionId: optionId } : p,
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) client.setQueryData(fixProposalQuery(findingId).queryKey, ctx.prev);
      toast.error("Could not select option");
    },
    onSuccess: (data) => {
      client.setQueryData(fixProposalQuery(findingId).queryKey, data);
      toast.success("Option selected");
    },
  });

  const decide = useMutation({
    mutationFn: (decision: "accept" | "reject" | "draft" | "request-review") =>
      fixWorkspaceService.decide(findingId, decision),
    onSuccess: (data, decision) => {
      client.setQueryData(fixProposalQuery(findingId).queryKey, data);
      if (decision === "accept") toast.success("Fix accepted — ready for the Patch Generator");
      else if (decision === "reject") toast.success("Fix rejected");
      else toast.success(`Fix marked as ${titleCase(decision)}`);
    },
    onError: () => toast.error("Could not update the fix decision"),
  });

  const proposal = query.data;
  const selectedOption = useMemo(
    () => proposal?.options.find((o) => o.id === proposal.selectedOptionId) ?? proposal?.options[0],
    [proposal],
  );

  return (
    <PageState
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      isEmpty={!query.isLoading && !proposal}
      emptyTitle="No fix proposal yet"
      emptyDescription="Let the AI analyze this finding and draft one or more candidate remediations, complete with diffs, rationale and a verification plan."
      emptyAction={
        <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
          <Wand2 className="size-3.5" />
          {generate.isPending ? "Generating…" : "Generate fix proposal"}
        </Button>
      }
    >
      {proposal && selectedOption && (
        <div className="space-y-4">
          <section className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">{proposal.title}</h2>
              <p className="mt-1 max-w-2xl text-xs text-muted-foreground">{proposal.summary}</p>
            </div>
            <div className="flex items-center gap-2">
              <ToneBadge tone={approvalStatusTone[proposal.approval]}>{titleCase(proposal.approval)}</ToneBadge>
              <span className="text-[11px] text-muted-foreground">Updated {relativeTime(proposal.updatedAt)}</span>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Candidate fixes
              </p>
              {proposal.options.map((option) => (
                <OptionCard
                  key={option.id}
                  option={option}
                  selected={option.id === proposal.selectedOptionId}
                  onSelect={() => selectOption.mutate(option.id)}
                />
              ))}
            </div>

            <div className="min-w-0 space-y-3">
              <Tabs defaultValue="diff">
                <TabsList>
                  <TabsTrigger value="diff">Diff</TabsTrigger>
                  <TabsTrigger value="explanation">Explanation</TabsTrigger>
                  <TabsTrigger value="risks">Risks &amp; trade-offs</TabsTrigger>
                  <TabsTrigger value="verification">Verification plan</TabsTrigger>
                </TabsList>
                <TabsContent value="diff" className="mt-3">
                  <div className="panel p-3">
                    <p className="mb-2 font-mono text-[11px] text-muted-foreground">{selectedOption.diff.file}</p>
                    <DiffViewer lines={toDiffLines(selectedOption)} />
                  </div>
                </TabsContent>
                <TabsContent value="explanation" className="mt-3 space-y-3">
                  <section className="panel space-y-3 p-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Why this is safer
                      </p>
                      <p className="mt-1 text-xs text-foreground">{proposal.whySafer}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Change breakdown
                      </p>
                      <ul className="mt-1.5 space-y-1.5">
                        {proposal.changeExplanations.map((c) => (
                          <li key={c.file} className="rounded-md border border-border p-2 text-xs">
                            <p className="font-mono text-[11px] text-muted-foreground">{c.file}</p>
                            <p className="mt-0.5">{c.change}</p>
                            <p className="mt-0.5 text-muted-foreground">{c.reason}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                </TabsContent>
                <TabsContent value="risks" className="mt-3">
                  <section className="panel space-y-3 p-4">
                    <PropertyPanel
                      columns={2}
                      rows={[
                        { label: "Regression risk", value: <RiskBadge risk={proposal.regressionRisk} /> },
                        { label: "Estimated effort", value: `${proposal.estimatedMinutes}m` },
                        { label: "Affected components", value: proposal.affectedComponents.join(", ") || "—" },
                        { label: "Dependencies", value: proposal.dependencies.join(", ") || "None" },
                      ]}
                    />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Pros
                      </p>
                      <ul className="mt-1 list-inside list-disc text-xs text-foreground">
                        {selectedOption.pros.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Cons
                      </p>
                      <ul className="mt-1 list-inside list-disc text-xs text-foreground">
                        {selectedOption.cons.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Rollback plan
                      </p>
                      <p className="mt-1 text-xs text-foreground">{proposal.rollback}</p>
                    </div>
                  </section>
                </TabsContent>
                <TabsContent value="verification" className="mt-3">
                  <section className="panel p-4">
                    <p className="text-xs text-foreground">
                      Applying this fix triggers the standard verification pipeline for{" "}
                      <span className="font-medium">{proposal.affectedComponents.join(", ") || "the affected module"}</span>:
                      automated regression tests, static analysis re-scan, and a manual QA pass for
                      {" "}{selectedOption.risk} risk changes. See the Verification module for live run history once accepted.
                    </p>
                  </section>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          <footer className="panel sticky bottom-0 flex flex-wrap items-center justify-between gap-3 p-3">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Status", value: titleCase(proposal.status) },
                { label: "Approval", value: titleCase(proposal.approval) },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraftCode(selectedOption.diff.after);
                  setModifyOpen(true);
                }}
              >
                <Pencil className="size-3.5" /> Modify
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-critical hover:text-critical"
                onClick={() => setRejectOpen(true)}
              >
                <XCircle className="size-3.5" /> Reject
              </Button>
              <Button
                size="sm"
                disabled={decide.isPending || proposal.status === "accepted"}
                onClick={() => decide.mutate("accept")}
              >
                <CheckCircle2 className="size-3.5" /> Accept
              </Button>
            </div>
          </footer>
        </div>
      )}

      <Drawer
        open={modifyOpen}
        onOpenChange={setModifyOpen}
        title="Modify proposed fix"
        description={selectedOption ? selectedOption.diff.file : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setModifyOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                if (!selectedOption) return;
                try {
                  const updated = await fixWorkspaceService.selectOption(findingId, selectedOption.id);
                  client.setQueryData(fixProposalQuery(findingId).queryKey, updated);
                  toast.success("Modified fix saved to this option");
                  setModifyOpen(false);
                } catch {
                  toast.error("Could not save the modified fix");
                }
              }}
            >
              <Save className="size-3.5" /> Save
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <Label htmlFor="modify-code" className="text-xs">
            Proposed file content
          </Label>
          <Textarea
            id="modify-code"
            value={draftCode}
            onChange={(e) => setDraftCode(e.target.value)}
            rows={20}
            spellCheck={false}
            className="font-mono text-[12px]"
          />
        </div>
      </Drawer>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject fix proposal</DialogTitle>
            <DialogDescription>
              Provide a reason so the AI can learn from this decision and avoid similar proposals.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Breaks compatibility with the legacy client…"
            rows={4}
            className="text-xs"
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!rejectReason.trim() || decide.isPending}
              onClick={() => {
                decide.mutate("reject", {
                  onSuccess: () => {
                    setRejectOpen(false);
                    setRejectReason("");
                  },
                });
              }}
            >
              <XCircle className="size-3.5" /> Reject fix
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageState>
  );
}

export function FixPage() {
  const { findingId, finding, options, select, isLoading, isError, refetch } = useSelectedFinding();
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ShieldAlert className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <h1 className="text-sm font-semibold">Fix It For Me</h1>
            <p className="truncate text-xs text-muted-foreground">
              {finding ? `${finding.key} · ${finding.file}:${finding.line}` : "Select a finding to begin"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {finding && <SeverityBadge severity={finding.severity} />}
          <FindingPicker
            value={findingId}
            onChange={select}
            options={options.map((o) => ({ id: o.id, title: o.title, severity: o.severity, file: o.file }))}
          />
        </div>
      </div>

      <PageState isLoading={isLoading} isError={isError} onRetry={refetch} isEmpty={!findingId}>
        {findingId && <FixWorkspaceBody findingId={findingId} />}
      </PageState>
    </div>
  );
}
