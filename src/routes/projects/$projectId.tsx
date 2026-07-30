import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectDetailPage } from "@/features/projects/project-detail-page";

export const Route = createFileRoute("/projects/$projectId")({
  head: () => ({
    meta: [
      { title: "Project details — AI Software Assurance Platform" },
      {
        name: "description",
        content:
          "Branches, languages, pipeline status, members and security posture for a connected repository.",
      },
      { property: "og:title", content: "Project details — AI Software Assurance Platform" },
      {
        property: "og:description",
        content: "Branches, pipeline status, members and security posture for a repository.",
      },
    ],
  }),
  component: ProjectDetailRoute,
});

function ProjectDetailRoute() {
  const { projectId } = Route.useParams();
  return (
    <AppShell>
      <ProjectDetailPage projectId={projectId} />
    </AppShell>
  );
}
