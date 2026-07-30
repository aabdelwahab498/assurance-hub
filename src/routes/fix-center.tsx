import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/fix-center")({
  head: () => ({
    meta: [
      { title: "Fix Center — AI Software Assurance Platform" },
      { name: "description", content: "Patch management with diff review, approvals and pull request creation." },
      { property: "og:title", content: "Fix Center — AI Software Assurance Platform" },
      { property: "og:description", content: "Patch management with diff review, approvals and pull request creation." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Fix Center"
        description="Patch management with diff review, approvals and pull request creation."
        volume={4}
        scope={["Current Code", "Suggested Patch", "Diff Viewer", "Before / After", "Explanation", "Approve / Reject", "Apply Later", "Create Pull Request"]}
      />
    </AppShell>
  ),
});
