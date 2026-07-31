import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { RemediationLayout } from "@/features/remediation/remediation-layout";

export const Route = createFileRoute("/remediation")({
  component: () => (
    <AppShell>
      <RemediationLayout />
    </AppShell>
  ),
});
