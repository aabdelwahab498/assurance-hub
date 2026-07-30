import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { AutomationLayout } from "@/features/automation/automation-layout";

export const Route = createFileRoute("/automation")({
  component: () => (
    <AppShell>
      <AutomationLayout />
    </AppShell>
  ),
});
