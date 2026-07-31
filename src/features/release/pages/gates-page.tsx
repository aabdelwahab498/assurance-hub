import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManagementLayout } from "@/shared/layouts";
import { ErrorState, LoadingState } from "@/shared/components";
import { QualityGateCard } from "@/shared/components/release";
import { qualityGateService } from "@/services/release";
import { currentAssessmentQuery, qualityGatesQuery } from "../queries";

export function QualityGatesPage() {
  const client = useQueryClient();
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const gates = useQuery({ ...qualityGatesQuery(id), enabled: Boolean(id) });

  const revalidate = async (ids: string[]) => {
    await qualityGateService.revalidate(ids);
    await client.invalidateQueries({ queryKey: ["release", "gates", id] });
    toast.success(`Re-validation requested for ${ids.length} gate${ids.length > 1 ? "s" : ""}.`);
  };

  const blocking = (gates.data ?? []).filter((g) => g.blocking && g.status !== "passed");

  return (
    <ManagementLayout
      title="Quality Gates"
      description="Weighted gates across security, testing, performance, accessibility, compliance and operations."
      actions={
        <Button size="sm" variant="outline" onClick={() => revalidate((gates.data ?? []).map((g) => g.id))}>
          <RefreshCw className="size-3.5" /> Re-validate all
        </Button>
      }
      toolbar={
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { label: "Total gates", value: gates.data?.length ?? 0 },
            { label: "Passed", value: (gates.data ?? []).filter((g) => g.status === "passed").length },
            { label: "Failed", value: (gates.data ?? []).filter((g) => g.status === "failed").length },
            { label: "Blocking open", value: blocking.length },
          ].map((s) => (
            <div key={s.label} className="panel p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
              <p className="text-xl font-semibold tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
      }
    >
      {gates.isError && <ErrorState onRetry={() => gates.refetch()} />}
      {gates.isLoading && <LoadingState label="Loading quality gates…" />}
      <div className="grid gap-3 xl:grid-cols-2">
        {gates.data?.map((gate) => (
          <QualityGateCard
            key={gate.id}
            gate={gate}
            onRevalidate={(g) => revalidate([g.id])}
            onOverride={(g) =>
              qualityGateService
                .override(g.id, "Override requested from Release Readiness Center")
                .then(() => {
                  client.invalidateQueries({ queryKey: ["release", "gates", id] });
                  toast.success(`Override requested for ${g.name}.`);
                })
            }
          />
        ))}
      </div>
    </ManagementLayout>
  );
}
