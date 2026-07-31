import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ReleaseLayout } from "@/features/release/release-layout";

export const Route = createFileRoute("/release")({
  component: () => (
    <AppShell>
      <ReleaseLayout />
    </AppShell>
  ),
});
