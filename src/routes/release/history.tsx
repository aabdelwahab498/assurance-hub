import { createFileRoute } from "@tanstack/react-router";
import { HistoryPage } from "@/features/release/pages/history-page";

export const Route = createFileRoute("/release/history")({
  head: () => ({
    meta: [
      { title: "Release History — AI Software Assurance Platform" },
      { name: "description", content: "Shipped, blocked and rolled-back releases with readiness scores and incident counts." },
      { property: "og:title", content: "Release History — AI Software Assurance Platform" },
      { property: "og:description", content: "Shipped, blocked and rolled-back releases with readiness scores and incident counts." },
    ],
  }),
  component: HistoryPage,
});
