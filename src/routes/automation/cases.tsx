import { createFileRoute } from "@tanstack/react-router";
import { TestCasesPage } from "@/features/automation/pages/cases-page";

export const Route = createFileRoute("/automation/cases")({
  validateSearch: (search: Record<string, unknown>): { suiteId?: string } => ({
    suiteId: typeof search.suiteId === "string" ? search.suiteId : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Test Cases — AI Software Assurance Platform" },
      {
        name: "description",
        content: "Browse, filter and maintain every automated test case across suites and runners.",
      },
      { property: "og:title", content: "Test Cases — AI Software Assurance Platform" },
      {
        property: "og:description",
        content: "Browse, filter and maintain every automated test case across suites and runners.",
      },
    ],
  }),
  component: CasesRoute,
});

function CasesRoute() {
  const { suiteId } = Route.useSearch();
  return <TestCasesPage suiteId={suiteId} />;
}
