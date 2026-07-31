/**
 * Shared standard issue-action set (Assign / Mark in progress / Resolve / Recheck / Create task)
 * used across the visibility pages. Presentation-only; wraps mutations + query invalidation.
 */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/shared/components";
import { optimizationTaskService, seoIssueService } from "@/services/seo";
import type { SeoIssue } from "@/services/seo/types";

export function IssueRowActions({ issue }: { issue: SeoIssue }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo"] });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ActionButton
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-[11px]"
        disabled={issue.status === "in-progress" || issue.status === "resolved"}
        onAction={async () => {
          await seoIssueService.assign(issue.id, "you", "You");
          invalidate();
        }}
        successMessage="Issue assigned to you"
      >
        Assign
      </ActionButton>
      <ActionButton
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-[11px]"
        disabled={issue.status === "in-progress" || issue.status === "resolved"}
        onAction={async () => {
          await seoIssueService.setStatus(issue.id, "in-progress");
          invalidate();
        }}
        successMessage="Marked in progress"
      >
        Mark in progress
      </ActionButton>
      <ActionButton
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-[11px]"
        disabled={issue.status === "resolved"}
        onAction={async () => {
          await seoIssueService.setStatus(issue.id, "resolved");
          invalidate();
        }}
        successMessage="Issue resolved"
      >
        Resolve
      </ActionButton>
      <Button
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-[11px]"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const result = await seoIssueService.recheck(issue.id);
            toast.info(result.message);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Recheck failed");
          } finally {
            setBusy(false);
            invalidate();
          }
        }}
      >
        Recheck
      </Button>
      <ActionButton
        size="sm"
        variant="outline"
        className="h-7 px-2 text-[11px]"
        disabled={Boolean(issue.taskId)}
        onAction={async () => {
          await optimizationTaskService.createFromIssue(issue.id);
          invalidate();
        }}
        successMessage="Optimization task created"
      >
        {issue.taskId ? "Task created" : "Create task"}
      </ActionButton>
    </div>
  );
}
