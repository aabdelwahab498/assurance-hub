import { createFileRoute } from "@tanstack/react-router";
import { TestSuitesPage } from "@/features/automation/pages/suites-page";

export const Route = createFileRoute("/automation/suites")({
  head: () => ({
    meta: [
      { title: "Test Suites — AI Software Assurance Platform" },
      { name: "description", content: "Organize UI, API, mobile and performance suites with ownership, tags and run policies." },
      { property: "og:title", content: "Test Suites — AI Software Assurance Platform" },
      { property: "og:description", content: "Organize UI, API, mobile and performance suites with ownership, tags and run policies." },
    ],
  }),
  component: TestSuitesPage,
});
