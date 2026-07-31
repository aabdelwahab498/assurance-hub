import { useQuery } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { PageState } from "@/shared/components";
import { BlockingIssuesPanel, ReleaseSummary } from "@/shared/components/release";
import { currentAssessmentQuery, readinessScoreQuery, releaseOverviewQuery } from "../queries";

export function BlockingIssuesPage() {
  const assessment = useQuery(currentAssessmentQuery());
  const overview = useQuery(releaseOverviewQuery("30d"));
  const score = useQuery({
    ...readinessScoreQuery(assessment.data?.id ?? ""),
    enabled: Boolean(assessment.data?.id),
  });

  return (
    <ManagementLayout
      title="Blocking Issues"
      description="Everything standing between this release candidate and a signed readiness certificate."
    >
      <PageState
        isLoading={overview.isLoading}
        isError={overview.isError}
        error={overview.error}
        onRetry={() => overview.refetch()}
        isEmpty={(overview.data?.blockingIssues.length ?? 0) === 0}
        emptyTitle="No blocking issues"
        emptyDescription="This release candidate has no outstanding blocking issues."
      >
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <BlockingIssuesPanel issues={overview.data?.blockingIssues ?? []} />
          {assessment.data && <ReleaseSummary assessment={assessment.data} score={score.data} />}
        </div>
      </PageState>
    </ManagementLayout>
  );
}
