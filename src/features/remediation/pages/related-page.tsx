import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Link2, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, PageState, SeverityBadge, StatusBadge, ToneBadge } from "@/shared/components";
import { relativeTime } from "@/shared/utils/format";
import { findingExplorerService } from "@/services/remediation";
import type { RelatedFindings, RemediationFinding } from "@/services/remediation/types";
import { IssueStatus } from "@/shared/enums";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";
import { relatedFindingsQuery } from "../queries";

function FindingRow({
  finding,
  reason,
  similarity,
  checked,
  onToggle,
}: {
  finding: RemediationFinding;
  reason: string;
  similarity?: number;
  checked: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <li className="flex items-start gap-2.5 rounded-md border border-border p-2.5">
      <Checkbox checked={checked} onCheckedChange={(v) => onToggle(Boolean(v))} className="mt-0.5" aria-label={finding.title} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium">{finding.title}</p>
          <div className="flex shrink-0 items-center gap-1.5">
            {similarity !== undefined && (
              <ToneBadge tone="info">{similarity}% match</ToneBadge>
            )}
            <SeverityBadge severity={finding.severity} />
          </div>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{reason}</p>
        <div className="mt-1 flex items-center gap-2">
          <StatusBadge kind="issue" status={finding.status} />
          <span className="font-mono text-[10px] text-muted-foreground">{finding.file}</span>
        </div>
      </div>
    </li>
  );
}

export function RelatedPage() {
  const selected = useSelectedFinding();
  const query = useQuery(relatedFindingsQuery(selected.findingId));
  const client = useQueryClient();
  const navigate = useNavigate();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [bulkStatus, setBulkStatus] = useState<string>(IssueStatus.Triaged);
  const [applying, setApplying] = useState(false);

  const related = query.data;

  const clusterFindings = useMemo(() => {
    if (!related) return [] as { finding: RemediationFinding; reason: string; similarity?: number }[];
    const rows: { finding: RemediationFinding; reason: string; similarity?: number }[] = [];
    related.duplicates.forEach((f) => rows.push({ finding: f, reason: "Duplicate finding", similarity: 92 }));
    related.connected.forEach((f) => rows.push({ finding: f, reason: "Connected finding", similarity: 68 }));
    related.rootCauseGroup.findings.forEach((f) => rows.push({ finding: f, reason: `Shares root cause: ${related.rootCauseGroup.label}`, similarity: 80 }));
    return rows;
  }, [related]);

  const selectedIds = Object.entries(checked).filter(([, v]) => v).map(([id]) => id);

  const applyFixApproach = () => {
    if (!selected.findingId) return;
    if (selectedIds.length === 0) {
      toast.error("Select at least one related finding first");
      return;
    }
    selected.select(selectedIds[0]);
    void navigate({ to: "/remediation/fix" });
    toast.success(`Opening Fix Workspace to apply the same approach to ${selectedIds.length} finding(s)`);
  };

  const updateClusterStatus = async () => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one related finding first");
      return;
    }
    setApplying(true);
    const previous = client.getQueryData<RelatedFindings>(relatedFindingsQuery(selected.findingId).queryKey);
    client.setQueryData(relatedFindingsQuery(selected.findingId).queryKey, (prev: RelatedFindings | undefined) => {
      if (!prev) return prev;
      const patch = (f: RemediationFinding) => (selectedIds.includes(f.id) ? { ...f, status: bulkStatus as RemediationFinding["status"] } : f);
      return {
        ...prev,
        duplicates: prev.duplicates.map(patch),
        connected: prev.connected.map(patch),
        rootCauseGroup: { ...prev.rootCauseGroup, findings: prev.rootCauseGroup.findings.map(patch) },
      };
    });
    try {
      await findingExplorerService.updateStatus(selectedIds, bulkStatus as RemediationFinding["status"]);
      toast.success(`Updated status for ${selectedIds.length} finding(s)`);
      setChecked({});
    } catch {
      client.setQueryData(relatedFindingsQuery(selected.findingId).queryKey, previous);
      toast.error("Could not update cluster status");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Related Findings"
        description="Clusters of similar, duplicate or root-shared findings with bulk remediation actions."
        actions={<FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />}
      />

      <PageState
        isLoading={selected.isLoading || query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        isEmpty={!selected.findingId || !related}
        emptyTitle="No related findings"
      >
        {related && (
          <div className="space-y-4">
            <section className="panel flex flex-wrap items-center gap-2 p-4">
              <p className="mr-auto text-xs text-muted-foreground">
                {selectedIds.length} of {clusterFindings.length} related findings selected
              </p>
              <Select value={bulkStatus} onValueChange={setBulkStatus}>
                <SelectTrigger className="h-8 w-[160px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(IssueStatus).map((s) => (
                    <SelectItem key={s} value={s} className="text-xs">
                      {s.replace("-", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="outline" onClick={updateClusterStatus} disabled={applying}>
                <Link2 className="size-3.5" /> Update status across cluster
              </Button>
              <Button size="sm" onClick={applyFixApproach}>
                <Wrench className="size-3.5" /> Apply same fix approach
              </Button>
            </section>

            <section className="panel p-4">
              <h3 className="mb-2 text-sm font-semibold">Cluster members</h3>
              <ul className="space-y-2">
                {clusterFindings.map(({ finding, reason, similarity }) => (
                  <FindingRow
                    key={finding.id}
                    finding={finding}
                    reason={reason}
                    similarity={similarity}
                    checked={Boolean(checked[finding.id])}
                    onToggle={(v) => setChecked((prev) => ({ ...prev, [finding.id]: v }))}
                  />
                ))}
                {clusterFindings.length === 0 && (
                  <p className="text-xs text-muted-foreground">No related findings detected for this finding.</p>
                )}
              </ul>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Repeated patterns</h3>
                <ul className="space-y-1.5">
                  {related.repeated.map((r, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs">
                      <span className="truncate">{r.pattern}</span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        ×{r.count} · {relativeTime(r.lastSeen)}
                      </span>
                    </li>
                  ))}
                  {related.repeated.length === 0 && <p className="text-xs text-muted-foreground">No repeated patterns found.</p>}
                </ul>
              </section>

              <section className="panel p-4">
                <h3 className="mb-2 text-sm font-semibold">Historically resolved</h3>
                <ul className="space-y-1.5">
                  {related.historical.map((h) => (
                    <li key={h.id} className="rounded-md border border-border p-2.5 text-xs">
                      <p className="font-medium">{h.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {h.resolution} · resolved {relativeTime(h.resolvedAt)}
                      </p>
                    </li>
                  ))}
                  {related.historical.length === 0 && <p className="text-xs text-muted-foreground">No historical resolutions recorded.</p>}
                </ul>
              </section>
            </div>
          </div>
        )}
      </PageState>
    </div>
  );
}
