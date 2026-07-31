import { createFileRoute } from "@tanstack/react-router";
import { AccessibilityPage } from "@/features/seo/pages/accessibility-page";

export const Route = createFileRoute("/seo/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility — AI Software Assurance Platform" },
      { name: "description", content: "WCAG, ARIA, contrast, focus order and landmark conformance." },
      { property: "og:title", content: "Accessibility — AI Software Assurance Platform" },
      { property: "og:description", content: "WCAG, ARIA, contrast, focus order and landmark conformance." },
    ],
  }),
  component: AccessibilityPage,
});
