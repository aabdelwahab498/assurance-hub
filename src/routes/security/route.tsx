import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { SecurityLayout } from "@/features/security/security-layout";

export const Route = createFileRoute("/security")({
  component: () => (
    <AppShell>
      <SecurityLayout />
    </AppShell>
  ),
});
