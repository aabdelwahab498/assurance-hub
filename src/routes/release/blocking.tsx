import { createFileRoute } from "@tanstack/react-router";
import { BlockingIssuesPage } from "@/features/release/pages/blocking-page";

export const Route = createFileRoute("/release/blocking")({
  head: () => ({
    meta: [
      { title: "Blocking Issues — AI Software Assurance Platform" },
      { name: "description", content: "Every issue blocking the current release candidate from certification." },
      { property: "og:title", content: "Blocking Issues — AI Software Assurance Platform" },
      { property: "og:description", content: "Every issue blocking the current release candidate from certification." },
    ],
  }),
  component: BlockingIssuesPage,
});
