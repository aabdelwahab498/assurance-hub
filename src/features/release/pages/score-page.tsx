import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { WorkspaceLayout } from "@/shared/layouts";
import { ErrorState, LoadingState } from "@/shared/components";
import { ReadinessGauge, ReleaseScoreCard, ScoreBreakdown } from "@/shared/components/release";
import { ChartPanel } from "@/features/security/components/charts";
import type { ReleaseDimension } from "@/services/release/types";
import { DimensionRadarChart, ReadinessTrendChart } from "../components/charts";
import {
  currentAssessmentQuery,
  readinessScoreQuery,
  readinessTrendQuery,
  simulatedScoreQuery,
} from "../queries";

export function ScoreBreakdownPage() {
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const score = useQuery({ ...readinessScoreQuery(id), enabled: Boolean(id) });
  const trend = useQuery({ ...readinessTrendQuery(id), enabled: Boolean(id) });
  const [overrides, setOverrides] = useState<Partial<Record<ReleaseDimension, number>>>({});
  const simulated = useQuery({
    ...simulatedScoreQuery(id, overrides),
    enabled: Boolean(id) && Object.keys(overrides).length > 0,
  });

  const active = simulated.data ?? score.data;

  if (score.isError) return <ErrorState onRetry={() => score.refetch()} />;
  if (!active) return <LoadingState label="Computing readiness score…" />;

  return (
    <WorkspaceLayout
      title="Readiness Score Breakdown"
      description="Weighted contribution of every assurance dimension, with what-if simulation before you commit to a release."
      actions={
        <Button variant="outline" size="sm" onClick={() => setOverrides({})} disabled={!Object.keys(overrides).length}>
          <RotateCcw className="size-3.5" /> Reset simulation
        </Button>
      }
      sidebar={
        <div className="panel flex flex-col items-center gap-3 p-5">
          <ReadinessGauge value={active.overall} threshold={active.threshold} verdict={active.verdict} />
          {Object.keys(overrides).length > 0 && (
            <p className="text-center text-xs text-muted-foreground">
              Simulated result — not persisted until re-validation runs.
            </p>
          )}
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {active.dimensions.map((d) => (
          <ReleaseScoreCard
            key={d.dimension}
            label={d.label}
            score={d.score}
            threshold={d.threshold}
            delta={d.delta}
            weight={d.weight}
          />
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Readiness trend" subtitle="Score history for this assessment" height={260}>
          <ReadinessTrendChart data={(trend.data ?? []).map((p) => ({ date: p.date, readiness: p.readiness }))} />
        </ChartPanel>
        <ChartPanel title="Dimension coverage" subtitle="Score against threshold per dimension" height={260}>
          <DimensionRadarChart dimensions={active.dimensions} />
        </ChartPanel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ScoreBreakdown dimensions={active.dimensions} />
        <section className="panel p-4">
          <h3 className="text-sm font-semibold">What-if simulation</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Adjust a dimension to preview the resulting overall readiness verdict.
          </p>
          <div className="mt-4 space-y-4">
            {(score.data?.dimensions ?? []).map((d) => (
              <div key={d.dimension}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{d.label}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {overrides[d.dimension] ?? d.score}
                  </span>
                </div>
                <Slider
                  className="mt-2"
                  min={0}
                  max={100}
                  step={1}
                  value={[overrides[d.dimension] ?? d.score]}
                  onValueChange={([value]) => setOverrides((prev) => ({ ...prev, [d.dimension]: value }))}
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
