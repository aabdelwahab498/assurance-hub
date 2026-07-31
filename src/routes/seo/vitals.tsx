import { createFileRoute } from "@tanstack/react-router";
import { VitalsPage } from "@/features/seo/pages/vitals-page";

export const Route = createFileRoute("/seo/vitals")({
  head: () => ({
    meta: [
      { title: "Core Web Vitals · SEO Intelligence" },
      { name: "description", content: "Track LCP, CLS, INP, TTFB, FCP and Speed Index against performance budgets." },
      { property: "og:title", content: "Core Web Vitals · SEO Intelligence" },
      { property: "og:description", content: "Track LCP, CLS, INP, TTFB, FCP and Speed Index against performance budgets." },
    ],
  }),
  component: VitalsPage,
});
