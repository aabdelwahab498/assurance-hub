import { CrawlabilityPage } from "@tanstack/react-router";
import { CrawlabilityPage } from "@/features/seo/pages/crawlability-page";

export const Route = CrawlabilityPage("/seo/crawlability")({
  head: () => ({
    meta: [
      { title: "Crawlability — AI Software Assurance Platform" },
      { name: "description", content: "Crawl statistics, broken links and crawl-blocking findings." },
      { property: "og:title", content: "Crawlability — AI Software Assurance Platform" },
      { property: "og:description", content: "Crawl statistics, broken links and crawl-blocking findings." },
    ],
  }),
  component: CrawlabilityPage,
});
