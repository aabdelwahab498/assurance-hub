import { createFileRoute } from "@tanstack/react-router";
import { BrowserLabPage } from "@/features/automation/pages/browsers-page";

export const Route = createFileRoute("/automation/browsers")({
  head: () => ({
    meta: [
      { title: "Browser Lab — AI Software Assurance Platform" },
      { name: "description", content: "Browser matrix, versions and parallel capacity." },
      { property: "og:title", content: "Browser Lab — AI Software Assurance Platform" },
      { property: "og:description", content: "Browser matrix, versions and parallel capacity." },
    ],
  }),
  component: BrowserLabPage,
});
