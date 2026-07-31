import { createFileRoute } from "@tanstack/react-router";
import { OptimizationTasksPage } from "@/features/seo/pages/tasks-page";

export const Route = createFileRoute("/seo/tasks")({
  head: () => ({
    meta: [
      { title: "Optimization Tasks — AI Software Assurance Platform" },
      { name: "description", content: "Convert SEO findings into prioritized, owned optimization work." },
      { property: "og:title", content: "Optimization Tasks — AI Software Assurance Platform" },
      { property: "og:description", content: "Convert SEO findings into prioritized, owned optimization work." },
    ],
  }),
  component: OptimizationTasksPage,
});
