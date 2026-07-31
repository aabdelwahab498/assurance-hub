import { createFileRoute } from "@tanstack/react-router";
import { VitalsPage } from "@/features/seo/pages/vitals-page";

export const Route = createFileRoute("/seo/vitals")({
  head: () => ({
    meta: [
      { title: "Core Web Vitals — AI Software Assurance Platform" },
      { name: "description", content: "LCP, CLS, INP, TTFB and Speed Index against performance budgets." },
      { property: "og:title", content: "Core Web Vitals — AI Software Assurance Platform" },
      { property: "og:description", content: "LCP, CLS, INP, TTFB and Speed Index against performance budgets." },
    ],
  }),
  component: VitalsPage,
});
