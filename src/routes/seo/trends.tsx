import { createFileRoute } from "@tanstack/react-router";
import { TrendsPage } from "@/features/seo/pages/trends-page";

export const Route = createFileRoute("/seo/trends")({
  head: () => ({
    meta: [
      { title: "Historical Trends — AI Software Assurance Platform" },
      { name: "description", content: "Long-run SEO, performance and crawl trend analysis." },
      { property: "og:title", content: "Historical Trends — AI Software Assurance Platform" },
      { property: "og:description", content: "Long-run SEO, performance and crawl trend analysis." },
    ],
  }),
  component: TrendsPage,
});
