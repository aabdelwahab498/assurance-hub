import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/quality")({
  head: () => ({
    meta: [
      { title: "Code Quality — AI Software Assurance Platform" },
      { name: "description", content: "Maintainability, complexity and technical debt analytics across the portfolio." },
      { property: "og:title", content: "Code Quality — AI Software Assurance Platform" },
      { property: "og:description", content: "Maintainability, complexity and technical debt analytics across the portfolio." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Code Quality"
        description="Maintainability, complexity and technical debt analytics across the portfolio."
        volume={4}
        scope={["Code Smells", "Duplicated Code", "Complexity", "Maintainability", "Architecture Violations", "Dead Code", "Performance Problems", "Technical Debt", "Trend Analysis"]}
      />
    </AppShell>
  ),
});
