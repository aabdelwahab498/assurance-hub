import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  GitBranch,
  GitPullRequestArrow,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  CodeViewer,
  EmptyState,
  PageState,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
} from "@/shared/components";
import { downloadBlob } from "@/shared/utils/file";
import { fixProposalQuery, patchBundleQuery } from "../queries";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";

function PatchBody({ findingId, optionId }: { findingId: string; optionId?: string }) {
  const bundleQuery = useQuery(patchBundleQuery(findingId, optionId));
  const [prOpen, setPrOpen] = useState(false);
  const [branch, setBranch] = useState("");
  const [reviewers, setReviewers] = useState("");
  const [labels, setLabels] = useState("remediation, ai-generated");
  const [prCreated, setPrCreated] = useState<{ number: number; url: string } | null>(null);

  const bundle = bundleQuery.data;

  const copyPatch = async () => {
    if (!bundle) return;
    try {
      await navigator.clipboard.writeText(bundle.patch);
      toast.success("Patch copied to clipboard");
    } catch {
      toast.error("Could not copy the patch");
    }
  };

  const downloadPatch = () => {
    if (!bundle) return;
    downloadBlob(new Blob([bundle.patch], { type: "text/x-diff" }), `${bundle.branchName.replace(/\//g, "-")}.patch`);
    toast.success("Patch downloaded");
  };

  const createPullRequest = () => {
    if (!bundle) return;
    const number = Math.floor(1000 + Math.random() * 9000);
    setPrCreated({ number, url: `https://git.internal/org/repo/pull/${number}` });
    toast.success(`Pull request #${number} created (simulated)`);
    setPrOpen(false);
  };

  return (
    <PageState
      isLoading={bundleQuery.isLoading}
      isError={bundleQuery.isError}
      onRetry={() => bundleQuery.refetch()}
      isEmpty={!bundleQuery.isLoading && !bundle}
    >
      {bundle && (
        <div className="space-y-4">
          <section className="panel space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Patch bundle</h2>
              {prCreated ? (
                <ToneBadge tone="success">
                  <CheckCircle2 className="size-3" /> PR #{prCreated.number} created
                </ToneBadge>
              ) : (
                <ToneBadge tone="muted">Not yet submitted</ToneBadge>
              )}
            </div>
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Branch", value: <span className="font-mono text-xs">{bundle.branchName}</span> },
                { label: "Commit message", value: <span className="whitespace-pre-line text-xs">{bundle.commitMessage}</span> },
                { label: "Pull request title", value: bundle.pullRequestTitle },
                { label: "Reviewers", value: bundle.reviewers.join(", ") },
              ]}
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Pull request body
              </p>
              <p className="mt-1 whitespace-pre-line text-xs text-foreground">{bundle.pullRequestBody}</p>
            </div>
            {prCreated && (
              <div className="rounded-md border border-success/30 bg-success/10 p-2.5 text-xs text-success">
                Simulated PR created:{" "}
                <a href={prCreated.url} target="_blank" rel="noreferrer" className="underline">
                  {prCreated.url}
                </a>
              </div>
            )}
          </section>

          <section className="panel space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Unified patch</h3>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={copyPatch}>
                  <Copy className="size-3.5" /> Copy
                </Button>
                <Button variant="outline" size="sm" onClick={downloadPatch}>
                  <Download className="size-3.5" /> Download
                </Button>
                <Button size="sm" onClick={() => setPrOpen(true)}>
                  <GitPullRequestArrow className="size-3.5" /> Create pull request
                </Button>
              </div>
            </div>
            <CodeViewer value={bundle.patch} language="diff" readOnly rows={16} />
          </section>

          <section className="panel p-4">
            <h3 className="mb-2 text-sm font-semibold">Checks required</h3>
            <ul className="flex flex-wrap gap-2 text-xs">
              {["Lint", "Unit tests", "Static analysis", "Regression suite"].map((c) => (
                <li key={c} className="rounded-md border border-border px-2 py-1 text-[11px]">
                  {c}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <Dialog open={prOpen} onOpenChange={setPrOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create pull request</DialogTitle>
            <DialogDescription>Confirm the branch, reviewers and labels before opening the PR.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="pr-branch" className="text-xs">
                Branch
              </Label>
              <Input
                id="pr-branch"
                value={branch || bundle?.branchName || ""}
                onChange={(e) => setBranch(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-reviewers" className="text-xs">
                Reviewers
              </Label>
              <Input
                id="pr-reviewers"
                value={reviewers || bundle?.reviewers.join(", ") || ""}
                onChange={(e) => setReviewers(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-labels" className="text-xs">
                Labels
              </Label>
              <Textarea id="pr-labels" value={labels} onChange={(e) => setLabels(e.target.value)} rows={2} className="text-xs" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPrOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={createPullRequest}>
              <GitPullRequestArrow className="size-3.5" /> Create pull request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageState>
  );
}

export function PatchPage() {
  const { findingId, finding, options, select, isLoading, isError, refetch } = useSelectedFinding();
  const proposalQuery = useQuery(fixProposalQuery(findingId));
  const proposal = proposalQuery.data;
  const accepted = proposal?.status === "accepted";

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <GitBranch className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <h1 className="text-sm font-semibold">Patch Generator</h1>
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

      <PageState
        isLoading={isLoading || proposalQuery.isLoading}
        isError={isError || proposalQuery.isError}
        onRetry={() => {
          refetch();
          proposalQuery.refetch();
        }}
        isEmpty={!findingId}
      >
        {findingId && !accepted && (
          <EmptyState
            icon={<Wrench className="size-5" />}
            title="No accepted fix to patch yet"
            description="Generate and accept a fix proposal in the Fix Workspace before a patch bundle can be produced."
            action={
              <Button asChild size="sm">
                <Link to="/remediation/fix">
                  <FileCode2 className="size-3.5" /> Open Fix Workspace
                </Link>
              </Button>
            }
          />
        )}
        {findingId && accepted && <PatchBody findingId={findingId} optionId={proposal?.selectedOptionId} />}
      </PageState>
    </div>
  );
}
