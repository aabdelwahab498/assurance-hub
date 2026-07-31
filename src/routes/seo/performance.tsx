import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/features/seo/pages/performance-page";

export const Route = createFileRoute("/seo/performance")({
  head: () => ({
    meta: [
      { title: "Performance — AI Software Assurance Platform" },
      { name: "description", content: "Resource weight, render-blocking assets and performance budget tracking." },
      { property: "og:title", content: "Performance — AI Software Assurance Platform" },
      { property: "og:description", content: "Resource weight, render-blocking assets and performance budget tracking." },
    ],
  }),
  component: PerformancePage,
});
