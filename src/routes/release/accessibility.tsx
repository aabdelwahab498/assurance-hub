import { createFileRoute } from "@tanstack/react-router";
import { CriteriaPage } from "@/features/release/pages/criteria-page";

export const Route = createFileRoute("/release/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility Readiness — AI Software Assurance Platform" },
      { name: "description", content: "WCAG 2.2 conformance checks, assistive-technology coverage and remediation status." },
      { property: "og:title", content: "Accessibility Readiness — AI Software Assurance Platform" },
      { property: "og:description", content: "WCAG 2.2 conformance checks, assistive-technology coverage and remediation status." },
    ],
  }),
  component: () => (
    <CriteriaPage family="accessibility" title="Accessibility Readiness" description="WCAG 2.2 conformance checks, assistive-technology coverage and remediation status." />
  ),
});
