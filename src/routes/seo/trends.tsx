import { createFileRoute } from "@tanstack/react-router";
import { TrendsPage } from "@/features/seo/pages/trends-page";

export const Route = createFileRoute("/seo/trends")({
  head: () => ({
    meta: [
      { title: "Historical Trends — Digital Experience Intelligence" },
      { name: "description", content: "Multi-metric SEO score trends and crawl statistics over time." },
      { property: "og:title", content: "Historical Trends — Digital Experience Intelligence" },
      { property: "og:description", content: "Multi-metric SEO score trends and crawl statistics over time." },
    ],
  }),
  component: TrendsPage,
});
