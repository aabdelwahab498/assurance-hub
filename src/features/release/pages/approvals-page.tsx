import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { WorkspaceLayout } from "@/shared/layouts";
import { ErrorState } from "@/shared/components";
import { usePlatformOptional } from "@/shared/contexts";
import { Permission } from "@/shared/enums";
import { ApprovalTimeline } from "@/shared/components/release";
import { formatDateTime } from "@/shared/utils/format";
import { approvalService } from "@/services/release";
import { ApprovalStatus } from "@/shared/enums";
import { approvalsQuery, currentAssessmentQuery, releaseCommentsQuery } from "../queries";

export function ApprovalsPage() {
  const client = useQueryClient();
  const platform = usePlatformOptional();
  const canApprove = platform ? platform.can(Permission.FixApprove) : true;
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const approvals = useQuery({ ...approvalsQuery(id), enabled: Boolean(id) });
  const comments = useQuery({ ...releaseCommentsQuery(id), enabled: Boolean(id) });
  const [body, setBody] = useState("");

  const decide = async (approvalId: string, decision: "approved" | "rejected") => {
    await approvalService.decide(
      approvalId,
      decision === "approved" ? ApprovalStatus.Approved : ApprovalStatus.Rejected,
    );
    await client.invalidateQueries({ queryKey: ["release", "approvals", id] });
    toast.success(`Approval ${decision}.`);
  };

  const submitComment = async () => {
    if (!body.trim()) return;
    await approvalService.addComment(id, body.trim());
    setBody("");
    await client.invalidateQueries({ queryKey: ["release", "comments", id] });
  };

  return (
    <WorkspaceLayout
      title="Approval Workflow"
      description="Multi-role sign-off chain with digital signature placeholders and a full decision audit trail."
      sidebar={
        <section className="panel">
          <header className="border-b border-border px-4 py-2.5">
            <h3 className="text-sm font-semibold">Discussion</h3>
          </header>
          <ul className="max-h-[420px] divide-y divide-border overflow-auto">
            {(comments.data ?? []).map((c) => (
              <li key={c.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[13px] font-medium">{c.author}</p>
                  <span className="font-mono text-[10px] text-muted-foreground">{formatDateTime(c.createdAt)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">{c.role}</p>
                <p className="mt-1 text-xs">{c.body}</p>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-border p-3">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Add an approval note…"
              className="min-h-20 text-xs"
            />
            <Button size="sm" className="w-full" onClick={submitComment} disabled={!body.trim()}>
              <Send className="size-3.5" /> Post comment
            </Button>
          </div>
        </section>
      }
    >
      {approvals.isError ? (
        <ErrorState onRetry={() => approvals.refetch()} />
      ) : (
        <ApprovalTimeline
          approvals={approvals.data ?? []}
          onDecide={canApprove ? (approval, decision) => decide(approval.id, decision) : undefined}
        />
      )}
    </WorkspaceLayout>
  );
}
