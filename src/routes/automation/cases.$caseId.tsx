import { createFileRoute } from "@tanstack/react-router";
import { CaseDetailPage } from "@/features/automation/pages/case-detail-page";

export const Route = createFileRoute("/automation/cases/$caseId")({
  head: () => ({
    meta: [
      { title: "Test Case Workspace — AI Software Assurance Platform" },
      { name: "description", content: "Step-by-step test authoring with assertions, history, artifacts and comments." },
      { property: "og:title", content: "Test Case Workspace — AI Software Assurance Platform" },
      { property: "og:description", content: "Step-by-step test authoring with assertions, history, artifacts and comments." },
    ],
  }),
  component: CaseDetailRoute,
});

function CaseDetailRoute() {
  const { caseId } = Route.useParams();
  return <CaseDetailPage caseId={caseId} />;
}
