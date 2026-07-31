import { CompetitorsPage } from "@tanstack/react-router";
import { CompetitorsPage } from "@/features/seo/pages/competitors-page";

export const Route = CompetitorsPage("/seo/competitors")({
  head: () => ({
    meta: [
      { title: "Competitor Analysis · SEO" },
      { name: "description", content: "Benchmark SEO performance against tracked competitors and close gaps." },
      { property: "og:title", content: "Competitor Analysis · SEO" },
      { property: "og:description", content: "Side-by-side SEO comparisons, gap analysis and task hand-off." },
    ],
  }),
  component: CompetitorsPage,
});
