import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ManagementLayout } from "@/shared/layouts";
import { LoadingState, ToneBadge } from "@/shared/components";
import { formatDate, titleCase } from "@/shared/utils/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { releaseTimelineQuery, versionComparisonQuery } from "../queries";

export function ComparePage() {
  const timeline = useQuery(releaseTimelineQuery(16));
  const entries = timeline.data ?? [];
  const [baseId, setBaseId] = useState("");
  const [targetId, setTargetId] = useState("");

  useEffect(() => {
    if (entries.length >= 2 && !baseId && !targetId) {
      setBaseId(entries[1].id);
      setTargetId(entries[0].id);
    }
  }, [entries, baseId, targetId]);

  const comparison = useQuery(versionComparisonQuery(baseId, targetId));

  return (
    <ManagementLayout
      title="Version Comparison"
      description="Dimension-by-dimension readiness delta between any two releases."
      toolbar={
        <div className="flex flex-wrap items-center gap-3">
          <Select value={baseId} onValueChange={setBaseId}>
            <SelectTrigger className="w-[240px]">
              <SelectValue placeholder="Base release" />
            </SelectTrigger>
            <SelectContent>
              {entries.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  v{e.version} — {e.projectName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ArrowRight className="size-4 text-muted-foreground" />
          <Select value={targetId} onValueChange={setTargetId}>
            <SelectTrigger className="w-[240px]">
              <SelectValue placeholder="Target release" />
            </SelectTrigger>
            <SelectContent>
              {entries.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  v{e.version} — {e.projectName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      }
    >
      {comparison.isLoading && <LoadingState label="Comparing releases…" />}
      {comparison.data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {[comparison.data.base, comparison.data.target].map((entry, index) => (
              <div key={entry.id} className="panel p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {index === 0 ? "Base" : "Target"}
                  </p>
                  <ToneBadge tone="muted">{entry.kind}</ToneBadge>
                </div>
                <p className="mt-1 font-mono text-lg font-semibold">v{entry.version}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.projectName} · {formatDate(entry.releasedAt)}
                </p>
                <div className="mt-3 flex gap-4 font-mono text-[10px] text-muted-foreground">
                  <span>readiness {entry.readinessScore}</span>
                  <span>{entry.changes} changes</span>
                  <span>{entry.incidents} incidents</span>
                </div>
              </div>
            ))}
          </div>

          <section className="panel divide-y divide-border">
            <header className="px-4 py-3">
              <h3 className="text-sm font-semibold">Dimension deltas</h3>
            </header>
            {comparison.data.dimensions.map((d) => (
              <div key={d.dimension} className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-4 px-4 py-2.5 text-[13px]">
                <span className="truncate">{titleCase(d.dimension.replace("-", " "))}</span>
                <span className="font-mono tabular-nums text-muted-foreground">{d.base}</span>
                <span className="font-mono tabular-nums">{d.target}</span>
                <span
                  className={cn(
                    "w-14 text-right font-mono tabular-nums",
                    d.delta > 0 ? "text-success" : d.delta < 0 ? "text-critical" : "text-muted-foreground",
                  )}
                >
                  {d.delta > 0 ? "+" : ""}
                  {d.delta}
                </span>
              </div>
            ))}
          </section>
        </>
      )}
    </ManagementLayout>
  );
}
