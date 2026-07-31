import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/seo/pages/settings-page";

export const Route = createFileRoute("/seo/settings")({
  head: () => ({
    meta: [
      { title: "SEO Settings — AI Software Assurance Platform" },
      { name: "description", content: "Audit policies, scoring rules, notifications, default reports and task templates." },
      { property: "og:title", content: "SEO Settings — AI Software Assurance Platform" },
      { property: "og:description", content: "Audit policies, scoring rules, notifications, default reports and task templates." },
    ],
  }),
  component: SettingsPage,
});
