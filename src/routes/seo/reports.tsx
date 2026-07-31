import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/seo/pages/reports-page";

export const Route = createFileRoute("/seo/reports")({
  head: () => ({
    meta: [
      { title: "SEO Reports — AI Software Assurance Platform" },
      { name: "description", content: "Executive, technical, performance, accessibility and content reporting." },
      { property: "og:title", content: "SEO Reports — AI Software Assurance Platform" },
      { property: "og:description", content: "Executive, technical, performance, accessibility and content reporting." },
    ],
  }),
  component: ReportsPage,
});
