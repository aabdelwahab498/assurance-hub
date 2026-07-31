import { createFileRoute } from "@tanstack/react-router";
import { OverviewPage } from "@/features/seo/pages/overview-page";

export const Route = createFileRoute("/seo/")({
  head: () => ({
    meta: [
      { title: "SEO & Digital Experience Intelligence — AI Software Assurance Platform" },
      { name: "description", content: "Executive SEO, performance, accessibility and AI-readiness scoring for the whole digital surface." },
      { property: "og:title", content: "SEO & Digital Experience Intelligence — AI Software Assurance Platform" },
      { property: "og:description", content: "Executive SEO, performance, accessibility and AI-readiness scoring for the whole digital surface." },
    ],
  }),
  component: OverviewPage,
});
