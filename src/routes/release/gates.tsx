import { createFileRoute } from "@tanstack/react-router";
import { QualityGatesPage } from "@/features/release/pages/gates-page";

export const Route = createFileRoute("/release/gates")({
  head: () => ({
    meta: [
      { title: "Quality Gates — AI Software Assurance Platform" },
      { name: "description", content: "Weighted release gates across security, testing, performance, accessibility and compliance." },
      { property: "og:title", content: "Quality Gates — AI Software Assurance Platform" },
      { property: "og:description", content: "Weighted release gates across security, testing, performance, accessibility and compliance." },
    ],
  }),
  component: QualityGatesPage,
});
