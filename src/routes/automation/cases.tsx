import { createFileRoute } from "@tanstack/react-router";
import { TestCasesPage } from "@/features/automation/pages/cases-page";

export const Route = createFileRoute("/automation/cases")({
  head: () => ({
    meta: [
      { title: "Test Cases — AI Software Assurance Platform" },
      { name: "description", content: "Browse, filter and maintain every automated test case across suites and runners." },
      { property: "og:title", content: "Test Cases — AI Software Assurance Platform" },
      { property: "og:description", content: "Browse, filter and maintain every automated test case across suites and runners." },
    ],
  }),
  component: TestCasesPage,
});
