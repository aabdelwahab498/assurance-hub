import { useQuery } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { VersionTimeline } from "@/shared/components/release";
import { LoadingState } from "@/shared/components";
import { releaseTimelineQuery } from "../queries";

export function HistoryPage() {
  const timeline = useQuery(releaseTimelineQuery(16));

  return (
    <ManagementLayout
      title="Release History"
      description="Every shipped, blocked and rolled-back release with its readiness score and post-release incident count."
    >
      {timeline.isLoading ? (
        <LoadingState label="Loading release history…" />
      ) : (
        <VersionTimeline entries={timeline.data ?? []} />
      )}
    </ManagementLayout>
  );
}
