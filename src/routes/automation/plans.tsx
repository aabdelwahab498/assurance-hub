import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/plans")({
  head: () => ({
    meta: [
      { title: "Test Plans — AI Software Assurance Platform" },
      { name: "description", content: "Group suites into release plans with entry and exit criteria." },
      { property: "og:title", content: "Test Plans — AI Software Assurance Platform" },
      { property: "og:description", content: "Group suites into release plans with entry and exit criteria." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Test Plans"
      description="Group suites into release plans with entry and exit criteria."
      volume={2}
      scope={["Release Plans", "Entry Criteria", "Exit Criteria", "Coverage"]}
    />
  ),
});
