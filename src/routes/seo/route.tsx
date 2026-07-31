import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { SeoLayout } from "@/features/seo/seo-layout";

export const Route = createFileRoute("/seo")({
  component: () => (
    <AppShell>
      <SeoLayout />
    </AppShell>
  ),
});
