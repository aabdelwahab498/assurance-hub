import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/seo/pages/reports-page";

export const Route = createFileRoute("/seo/reports")({
  head: () => ({
    meta: [
      { title: "SEO Reports — Digital Experience Intelligence" },
      { name: "description", content: "Generate and distribute executive and technical SEO reporting packs." },
      { property: "og:title", content: "SEO Reports — Digital Experience Intelligence" },
      { property: "og:description", content: "Generate and distribute executive and technical SEO reporting packs." },
    ],
  }),
  component: ReportsPage,
});
