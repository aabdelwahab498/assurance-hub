import { createFileRoute } from "@tanstack/react-router";
import { RisksPage } from "@/features/release/pages/risks-page";

export const Route = createFileRoute("/release/risks")({
  head: () => ({
    meta: [
      { title: "Release Risk Assessment — AI Software Assurance Platform" },
      { name: "description", content: "Likelihood and impact scoring across business, technical, operational and compliance risk." },
      { property: "og:title", content: "Release Risk Assessment — AI Software Assurance Platform" },
      { property: "og:description", content: "Likelihood and impact scoring across business, technical, operational and compliance risk." },
    ],
  }),
  component: RisksPage,
});
