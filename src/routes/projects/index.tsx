import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectsPage } from "@/features/projects/projects-page";

export const Route = createFileRoute("/projects/")({
  head: () => ({
    meta: [
      { title: "Projects — AI Software Assurance Platform" },
      {
        name: "description",
        content:
          "Manage repositories connected from GitHub, GitLab, Azure DevOps and Bitbucket with quality and security scoring.",
      },
      { property: "og:title", content: "Projects — AI Software Assurance Platform" },
      {
        property: "og:description",
        content: "Repository management with quality, coverage and vulnerability scoring.",
      },
    ],
  }),
  component: () => (
    <AppShell>
      <ProjectsPage />
    </AppShell>
  ),
});
