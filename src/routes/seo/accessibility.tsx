import { createFileRoute } from "@tanstack/react-router";
import { AccessibilityPage } from "@/features/seo/pages/accessibility-page";

export const Route = createFileRoute("/seo/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility · SEO Intelligence" },
      { name: "description", content: "WCAG coverage matrix and violations grid with remediation hand-off." },
      { property: "og:title", content: "Accessibility · SEO Intelligence" },
      { property: "og:description", content: "WCAG coverage matrix and violations grid with remediation hand-off." },
    ],
  }),
  component: AccessibilityPage,
});
