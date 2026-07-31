import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { HomePage } from "@/features/home/home-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Copilot Home — AI Software Assurance Platform" },
      {
        name: "description",
        content:
          "Analyze websites, applications and APIs with AI-powered testing, security, SEO, performance and automated remediation.",
      },
      { property: "og:title", content: "AI Copilot Home — AI Software Assurance Platform" },
      {
        property: "og:description",
        content: "Your AI engineering assistant for testing, security, SEO and release readiness.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <HomePage />
    </AppShell>
  ),
});
