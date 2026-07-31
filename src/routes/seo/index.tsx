import { createFileRoute } from "@tanstack/react-router";
import { OverviewPage } from "@/features/seo/pages/overview-page";

export const Route = createFileRoute("/seo/")({
  head: () => ({
    meta: [
      { title: "SEO Overview — Digital Experience Intelligence" },
      { name: "description", content: "Executive dashboard for SEO, performance, accessibility and AI search readiness." },
      { property: "og:title", content: "SEO Overview — Digital Experience Intelligence" },
      { property: "og:description", content: "Executive dashboard for SEO, performance, accessibility and AI search readiness." },
    ],
  }),
  component: OverviewPage,
});
