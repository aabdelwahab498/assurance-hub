import { createFileRoute } from "@tanstack/react-router";
import { TestPlansPage } from "@/features/automation/pages/plans-page";

export const Route = createFileRoute("/automation/plans")({
  head: () => ({
    meta: [
      { title: "Test Plans — AI Software Assurance Platform" },
      { name: "description", content: "Group suites into release plans with entry and exit criteria." },
      { property: "og:title", content: "Test Plans — AI Software Assurance Platform" },
      { property: "og:description", content: "Group suites into release plans with entry and exit criteria." },
    ],
  }),
  component: TestPlansPage,
});
