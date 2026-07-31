import { PerformancePage } from "@tanstack/react-router";
import { PerformancePage } from "@/features/seo/pages/performance-page";

export const Route = PerformancePage("/seo/performance")({
  head: () => ({
    meta: [
      { title: "Performance · SEO Intelligence" },
      { name: "description", content: "Resource breakdown, render-blocking assets and budget tracking for page performance." },
      { property: "og:title", content: "Performance · SEO Intelligence" },
      { property: "og:description", content: "Resource breakdown, render-blocking assets and budget tracking for page performance." },
    ],
  }),
  component: PerformancePage,
});
