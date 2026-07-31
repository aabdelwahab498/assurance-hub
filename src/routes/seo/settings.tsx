import { SettingsPage } from "@tanstack/react-router";
import { SettingsPage } from "@/features/seo/pages/settings-page";

export const Route = SettingsPage("/seo/settings")({
  head: () => ({
    meta: [
      { title: "SEO Settings" },
      { name: "description", content: "Configure audit policies, scoring rules, notifications, reports and task templates." },
      { property: "og:title", content: "SEO Settings" },
      { property: "og:description", content: "Central configuration for the SEO & Digital Experience Intelligence Center." },
    ],
  }),
  component: SettingsPage,
});
