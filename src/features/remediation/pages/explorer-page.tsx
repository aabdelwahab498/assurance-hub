import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Bug, Clock3, FileCode2, Search, ShieldAlert, Stethoscope, Tag, Wrench } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PropertyPanel, SeverityBadge, StatusBadge, ToneBadge, PageState } from "@/shared/components";
import { CodeEditor } from "@/features/automation/components/viewers";
import { formatDateTime, relativeTime, titleCase } from "@/shared/utils/format";
import { IssueStatus } from "@/shared/enums";
import type { RemediationFinding } from "@/services/remediation/types";
import { findingExplorerService } from "@/services/remediation";
import {
  remediationFacetsQuery,
  remediationFindingsQuery,
  remediationTimelineQuery,
  sourceFileQuery,
} from "../queries";
import { useSelectedFinding } from "../use-selected-finding";

type FacetKey = "modules" | "severities" | "statuses" | "categories" | "projects" | "owners";

const facetGroups: { key: FacetKey; label: string; filterKey: string }[] = [
  { key: "modules", label: "Module", filterKey: "module" },
  { key: "severities", label: "Severity", filterKey: "severity" },
  { key: "statuses", label: "Status", filterKey: "status" },
  { key: "categories", label: "Category", filterKey: "category" },
];

export function ExplorerPage() {
  const navigate = useNavigate();
  const { select } = useSelectedFinding();
  const [term, setTerm] = useState("");
  const [activeFacets, setActiveFacets] = useState<Record<string, string[]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState("riskScore");

  const facets = useQuery(remediationFacetsQuery());
  const listQuery = useQuery(
    remediationFindingsQuery({
      search: term || undefined,
      page: 1,
      pageSize: 100,
      sortBy,
      sortDir: "desc",
      filters: Object.fromEntries(Object.entries(activeFacets).map(([k, v]) => [k, v])),
    }),
  );

  const findings = listQuery.data?.items ?? [];
  const selected = findings.find((f) => f.id === selectedId) ?? findings[0];
  const timeline = useQuery(remediationTimelineQuery(selected?.id));
  const source = useQuery(sourceFileQuery(selected?.id, selected?.file));

  const toggleFacetValue = (filterKey: string, value: string) => {
    setActiveFacets((prev) => {
      const current = prev[filterKey] ?? [];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      return { ...prev, [filterKey]: next };
    });
  };

  const setOwner = (row: RemediationFinding, owner: string) => {
    findingExplorerService
      .assign([row.id], owner)
      .then(() => {
        void listQuery.refetch();
        toast.success(`Assigned to ${owner}.`);
      })
      .catch(() => toast.error("Could not assign owner."));
  };

  const setStatus = (row: RemediationFinding, status: string) => {
    findingExplorerService
      .updateStatus([row.id], status as RemediationFinding["status"])
      .then(() => {
        void listQuery.refetch();
        toast.success(`Status set to ${titleCase(status)}.`);
      })
      .catch(() => toast.error("Could not update status."));
  };

  const goAnalyze = (target: "root-cause" | "fix") => {
    if (!selected) return;
    select(selected.id);
    void navigate({ to: `/remediation/${target}` });
  };

  const facetSections = useMemo(
    () =>
      facetGroups.map((group) => ({
        ...group,
        items: (facets.data?.[group.key] as { value: string; count: number }[] | undefined) ?? [],
      })),
    [facets.data],
  );

  return (
    <div className="flex min-h-0 flex-1 gap-4">
      {/* Left: faceted rail */}
      <aside className="hidden w-[220px] shrink-0 space-y-4 lg:block">
        <div className="panel p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Investigate</p>
          <p className="text-xs text-muted-foreground">
            Explore issues by facet, inspect code in place and act without leaving the flow.
          </p>
        </div>
        {facetSections.map((group) => (
          <div key={group.key} className="panel p-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{group.label}</p>
            <div className="space-y-1.5">
              {group.items.map((item) => {
                const checked = (activeFacets[group.filterKey] ?? []).includes(item.value);
                return (
                  <label key={item.value} className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox checked={checked} onCheckedChange={() => toggleFacetValue(group.filterKey, item.value)} />
                    <span className="min-w-0 flex-1 truncate">{titleCase(String(item.value))}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">{item.count}</span>
                  </label>
                );
              })}
              {group.items.length === 0 && <p className="text-[11px] text-muted-foreground">No data.</p>}
            </div>
          </div>
        ))}
      </aside>

      {/* Middle: virtualised-style list */}
      <div className="flex min-h-0 w-full max-w-sm shrink-0 flex-col panel">
        <div className="flex items-center gap-2 border-b border-border p-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Explore findings…" className="h-8 pl-8 text-xs" />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-8 w-[110px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="riskScore">Risk</SelectItem>
              <SelectItem value="detectedAt">Newest</SelectItem>
              <SelectItem value="ageDays">Oldest</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <PageState isLoading={listQuery.isLoading} isError={listQuery.isError} onRetry={() => listQuery.refetch()} isEmpty={findings.length === 0} skeleton="rows">
          <ScrollArea className="min-h-0 flex-1" style={{ height: "calc(100vh - 260px)" }}>
            <ul>
              {findings.map((f) => (
                <li key={f.id}>
                  <button
                    onClick={() => setSelectedId(f.id)}
                    className={`flex w-full flex-col gap-1 border-b border-border px-3 py-2.5 text-left transition-colors hover:bg-accent/50 ${
                      selected?.id === f.id ? "bg-accent" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-medium">{f.title}</span>
                      <SeverityBadge severity={f.severity} />
                    </div>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {f.file}:{f.line}
                    </span>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <Clock3 className="size-3" /> {relativeTime(f.updatedAt)}
                      <Tag className="size-3" /> {titleCase(f.category)}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </PageState>
      </div>

      {/* Right: inspector */}
      <div className="min-h-0 flex-1 overflow-auto panel p-4">
        {!selected ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Select a finding to inspect it.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">{selected.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{selected.description}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="outline" onClick={() => goAnalyze("root-cause")}>
                  <Stethoscope className="size-3.5" /> Root cause
                </Button>
                <Button size="sm" onClick={() => goAnalyze("fix")}>
                  <Wrench className="size-3.5" /> Fix it for me
                </Button>
              </div>
            </div>

            <PropertyPanel
              columns={2}
              rows={[
                { label: "Severity", value: <SeverityBadge severity={selected.severity} /> },
                { label: "Confidence", value: `${Math.round(selected.confidence * 100)}%` },
                { label: "Analyzer", value: titleCase(selected.analyzer) },
                { label: "File:Line", value: `${selected.file}:${selected.line}` },
                {
                  label: "Owner",
                  value: (
                    <Select value={selected.owner ?? "unassigned"} onValueChange={(v) => setOwner(selected, v)}>
                      <SelectTrigger className="h-7 w-[150px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {(facets.data?.owners ?? []).map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ),
                },
                {
                  label: "Status",
                  value: (
                    <Select value={selected.status} onValueChange={(v) => setStatus(selected, v)}>
                      <SelectTrigger className="h-7 w-[150px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(IssueStatus).map((s) => (
                          <SelectItem key={s} value={s}>
                            {titleCase(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ),
                },
                { label: "Debt", value: `${selected.debtMinutes} min` },
                { label: "Risk score", value: `${selected.priority} · ${selected.occurrences} occurrences` },
                { label: "Tags", value: selected.tags.length ? selected.tags.map((t) => <ToneBadge key={t} tone="muted" className="mr-1">{t}</ToneBadge>) : "—" },
              ]}
            />

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <FileCode2 className="size-3.5" /> Code snippet
              </p>
              {source.isLoading ? (
                <p className="text-xs text-muted-foreground">Loading source…</p>
              ) : source.data ? (
                <div className="h-64 overflow-hidden rounded-md border border-border">
                  <CodeEditor value={source.data.content} language={source.data.language} readOnly rows={16} />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No source preview available.</p>
              )}
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <ShieldAlert className="size-3.5" /> Timeline
              </p>
              <ul className="space-y-2">
                {timeline.data?.map((e) => (
                  <li key={e.id} className="flex items-start gap-2 text-xs">
                    <Bug className="mt-0.5 size-3 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="text-foreground">{e.summary}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {e.actor} · {formatDateTime(e.at)}
                      </p>
                    </div>
                  </li>
                ))}
                {!timeline.isLoading && !timeline.data?.length && (
                  <p className="text-xs text-muted-foreground">No history recorded yet.</p>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
