import { createFileRoute } from "@tanstack/react-router";
import { EnvironmentsPage } from "@/features/automation/pages/environments-page";

export const Route = createFileRoute("/automation/environments")({
  head: () => ({
    meta: [
      { title: "Environments — AI Software Assurance Platform" },
      { name: "description", content: "Environment configuration, variables and secrets." },
      { property: "og:title", content: "Environments — AI Software Assurance Platform" },
      { property: "og:description", content: "Environment configuration, variables and secrets." },
    ],
  }),
  component: EnvironmentsPage,
});
