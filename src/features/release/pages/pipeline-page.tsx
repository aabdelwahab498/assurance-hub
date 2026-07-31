import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConsoleLayout } from "@/shared/layouts";
import { ErrorState, LogViewer } from "@/shared/components";
import { PipelineViewer } from "@/shared/components/release";
import { pipelineService } from "@/services/release";
import { currentAssessmentQuery, pipelineStagesQuery, stageLogQuery } from "../queries";

export function PipelinePage() {
  const client = useQueryClient();
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const stages = useQuery({ ...pipelineStagesQuery(id), enabled: Boolean(id) });
  const [stageId, setStageId] = useState<string>();
  const activeStageId = stageId ?? stages.data?.[0]?.id ?? "";
  const log = useQuery({ ...stageLogQuery(activeStageId), enabled: Boolean(activeStageId) });

  return (
    <ConsoleLayout
      title="Release Validation Pipeline"
      description="Sequenced validation stages — every gate must clear before the release certificate can be issued."
      actions={
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() =>
              pipelineService.run(id).then(() => {
                client.invalidateQueries({ queryKey: ["release", "pipeline", id] });
                toast.success("Validation pipeline started.");
              })
            }
          >
            <Play className="size-3.5" /> Run pipeline
          </Button>
          <Button size="sm" variant="outline" onClick={() => pipelineService.cancel(id).then(() => toast("Pipeline cancellation requested."))}>
            <Square className="size-3.5" /> Cancel
          </Button>
        </div>
      }
    >
      {stages.isError ? (
        <ErrorState onRetry={() => stages.refetch()} />
      ) : (
        <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div className="min-h-0 overflow-auto border-b border-border p-3 lg:border-b-0 lg:border-r">
            <PipelineViewer
              stages={stages.data ?? []}
              activeStageId={activeStageId}
              onSelect={(stage) => setStageId(stage.id)}
            />
          </div>
          <div className="min-h-0 overflow-hidden p-3">
            <LogViewer
              logs={(log.data ?? []).map((line, index) => ({
                id: `${activeStageId}-${index}`,
                timestamp: new Date().toISOString(),
                level: line.toLowerCase().includes("error")
                  ? ("error" as const)
                  : line.toLowerCase().includes("warn")
                    ? ("warn" as const)
                    : ("info" as const),
                source: "pipeline",
                message: line,
              }))}
              height={560}
            />
          </div>
        </div>
      )}
    </ConsoleLayout>
  );
}
