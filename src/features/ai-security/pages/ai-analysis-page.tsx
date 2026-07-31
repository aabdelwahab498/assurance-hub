import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import {
  BookOpen,
  Brain,
  FileBarChart,
  GaugeCircle,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  DataGrid,
  ErrorState,
  FormShell,
  type DataGridColumn,
  LoadingState,
  MetricCard,
  MetricCardSkeleton,
  PriorityBadge,
  PropertyPanel,
  RiskBadge,
  SeverityBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
  ToneBadge,
} from "@/shared/components";
import { ActionButton } from "@/shared/components";
import { Permission } from "@/shared/enums";
import { MonitoringLayout, ManagementLayout } from "@/shared/layouts";
import { useEntityTable } from "@/shared/hooks";
import { formatDateTime, relativeTime, titleCase } from "@/shared/utils/format";
import { riskTone } from "@/shared/utils/mappings";
import { aiRecommendationService, aiSettingsService, investigationService } from "@/services/ai-security";
import type { AiInvestigation, AiRecommendation } from "@/services/ai-security/types";
import {
  aiOverviewQuery,
  aiReportsQuery,
  aiSettingsQuery,
  investigationDetailQuery,
  investigationsQuery,
  knowledgeQuery,
  recommendationsByInvestigationQuery,
  riskMatrixQuery,
  rootCauseQuery,
  threatModelsQuery,
} from "../queries";
import { aiReportService } from "@/services/ai-security";
import { ExportFormat } from "@/shared/enums";

/* ----------------------------------------------------------- investigations */

function InvestigationsTab() {
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const table = useEntityTable<AiInvestigation>({
    key: "ai-security.investigations",
    fetcher: (params) => investigationService.list(params),
    identify: (row) => row.id,
    columns: ["title", "status", "risk", "confidence"],
    defaultPageSize: 10,
  });

  const detail = useQuery({ ...investigationDetailQuery(selectedId ?? ""), enabled: Boolean(selectedId) });
  const rootCause = useQuery({ ...rootCauseQuery(selectedId ?? ""), enabled: Boolean(selectedId) });
  const recs = useQuery({ ...recommendationsByInvestigationQuery(selectedId ?? ""), enabled: Boolean(selectedId) });
  const client = useQueryClient();

  const columns: DataGridColumn<AiInvestigation>[] = [
    {
      id: "title",
      header: "Investigation",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.title}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">{row.key} · {row.projectName}</p>
        </div>
      ),
    },
    { id: "severity", header: "Severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
    { id: "risk", header: "Risk", cell: (row) => <RiskBadge risk={row.risk} /> },
    { id: "status", header: "Status", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{titleCase(row.status)}</ToneBadge> },
    { id: "confidence", header: "Confidence", align: "right", hideBelow: "lg", cell: (row) => <span className="font-mono text-xs">{row.confidence.value}%</span> },
  ];

  async function accept(rec: AiRecommendation) {
    // TODO: replace with POST /ai-security/recommendations/{id}/approval once ASP.NET Core API is available.
    client.setQueryData(recommendationsByInvestigationQuery(selectedId ?? "").queryKey, (prev: AiRecommendation[] | undefined) =>
      prev?.map((r) => (r.id === rec.id ? { ...r, approval: "approved" } : r)),
    );
    try {
      await aiRecommendationService.setApproval(rec.id, "approved");
      toast.success("Recommendation accepted");
      client.invalidateQueries({ queryKey: ["ai-security", "recommendations"] });
    } catch {
      toast.error("Could not accept recommendation");
    }
  }

  async function dismiss(rec: AiRecommendation) {
    client.setQueryData(recommendationsByInvestigationQuery(selectedId ?? "").queryKey, (prev: AiRecommendation[] | undefined) =>
      prev?.map((r) => (r.id === rec.id ? { ...r, approval: "rejected" } : r)),
    );
    try {
      await aiRecommendationService.setApproval(rec.id, "rejected");
      toast.success("Recommendation dismissed");
      client.invalidateQueries({ queryKey: ["ai-security", "recommendations"] });
    } catch {
      toast.error("Could not dismiss recommendation");
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <DataGrid
        columns={columns}
        rows={table.rows}
        rowKey={(row) => row.id}
        isLoading={table.isLoading}
        isError={table.isError}
        onRetry={() => table.refresh()}
        search={table.search}
        onSearchChange={table.setSearch}
        searchPlaceholder="Search investigations, projects, findings…"
        page={table.page}
        pageSize={table.pageSize}
        total={table.total}
        onPageChange={table.setPage}
        onRowClick={(row) => setSelectedId(row.id)}
        emptyTitle="No investigations found"
        emptyDescription="Adjust your search to find AI-driven investigations."
      />

      <div className="space-y-4">
        {!selectedId && (
          <div className="panel p-8 text-center text-sm text-muted-foreground">
            Select an investigation to view its AI timeline, root cause and recommendations.
          </div>
        )}
        {selectedId && detail.isLoading && <LoadingState label="Loading investigation…" />}
        {selectedId && detail.isError && <ErrorState onRetry={() => detail.refetch()} />}
        {selectedId && detail.data && (
          <>
            <section className="panel p-4">
              <h3 className="text-sm font-semibold">{detail.data.investigation.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{detail.data.investigation.summary}</p>
              <PropertyPanel
                className="mt-3"
                columns={2}
                rows={[
                  { label: "Severity", value: <SeverityBadge severity={detail.data.investigation.severity} /> },
                  { label: "Risk", value: <RiskBadge risk={detail.data.investigation.risk} /> },
                  { label: "Confidence", value: `${detail.data.investigation.confidence.value}%` },
                  { label: "Assigned to", value: detail.data.investigation.assignedTo ?? "Unassigned" },
                ]}
              />
            </section>

            <section className="panel p-4">
              <h3 className="mb-2 text-sm font-semibold">Root cause analysis</h3>
              {rootCause.isLoading && <LoadingState label="Analyzing…" />}
              {rootCause.data && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{rootCause.data.summary}</p>
                  <RootCauseNode node={rootCause.data.root} depth={0} />
                </div>
              )}
            </section>

            <section className="panel p-4">
              <h3 className="mb-2 text-sm font-semibold">Attack chain &amp; timeline</h3>
              <Timeline
                items={(detail.data.notes ?? []).slice(0, 6).map((n) => ({
                  id: n.id,
                  title: `${n.author} (${n.role})`,
                  description: n.body,
                  timestamp: n.createdAt,
                  tone: "info" as const,
                }))}
              />
            </section>

            <section className="panel p-4">
              <h3 className="mb-3 text-sm font-semibold">Recommendations</h3>
              <div className="space-y-3">
                {(recs.data ?? []).map((rec) => (
                  <article key={rec.id} className="rounded-md border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{rec.title}</p>
                      <ToneBadge tone={rec.approval === "approved" ? "success" : rec.approval === "rejected" ? "critical" : "muted"}>
                        {titleCase(rec.approval)}
                      </ToneBadge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{rec.recommendedFix}</p>
                    <div className="mt-2 flex gap-2">
                      <ActionButton size="sm" permission={Permission.FixApprove} onAction={() => accept(rec)} disabled={rec.approval === "approved"} aria-label={`Accept ${rec.title}`}>
                        Accept
                      </ActionButton>
                      <ActionButton size="sm" variant="outline" permission={Permission.FixApprove} onAction={() => dismiss(rec)} disabled={rec.approval === "rejected"} aria-label={`Dismiss ${rec.title}`}>
                        Dismiss
                      </ActionButton>
                    </div>
                  </article>
                ))}
                {recs.data?.length === 0 && (
                  <p className="text-xs text-muted-foreground">No recommendations generated for this investigation.</p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function RootCauseNode({ node, depth }: { node: import("@/services/ai-security/types").RootCauseNode; depth: number }) {
  return (
    <div style={{ paddingLeft: depth * 14 }} className="border-l border-border pl-3">
      <p className="text-xs font-medium">{node.title}</p>
      <p className="text-[11px] text-muted-foreground">{node.detail}</p>
      {node.children?.map((child) => <RootCauseNode key={child.id} node={child} depth={depth + 1} />)}
    </div>
  );
}

/* ------------------------------------------------------------ threat models */

function ThreatModelsTab() {
  const query = useQuery(threatModelsQuery());
  if (query.isLoading) return <LoadingState label="Loading threat models…" />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  if (!query.data?.length)
    return <div className="panel p-8 text-center text-sm text-muted-foreground">No threat models available yet.</div>;
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      {query.data.map((model) => (
        <section key={model.id} className="panel p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{model.name}</h3>
            <span className="text-[11px] text-muted-foreground">updated {relativeTime(model.updatedAt)}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{model.scope}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-semibold tabular-nums">{model.threats.length}</p>
              <p className="text-[10px] uppercase text-muted-foreground">Threats</p>
            </div>
            <div>
              <p className="text-lg font-semibold tabular-nums">{model.mitigations.length}</p>
              <p className="text-[10px] uppercase text-muted-foreground">Mitigations</p>
            </div>
            <div>
              <p className="text-lg font-semibold tabular-nums">{model.controls.length}</p>
              <p className="text-[10px] uppercase text-muted-foreground">Controls</p>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5">
            {model.threats.slice(0, 4).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate">{t.title}</span>
                <RiskBadge risk={t.risk} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- risk matrix */

function RiskMatrixTab() {
  const query = useQuery(riskMatrixQuery());
  if (query.isLoading) return <LoadingState label="Loading risk matrix…" />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const matrix = query.data;
  if (!matrix) return null;
  const likelihoods = [5, 4, 3, 2, 1];
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
      <section className="panel p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">AI risk heatmap</h3>
          <span className="font-mono text-[10px] text-muted-foreground">likelihood × impact</span>
        </div>
        <div className="mt-3 grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1">
          {likelihoods.map((l) => (
            <div key={l} className="contents">
              <span className="grid place-items-center pr-1 font-mono text-[10px] text-muted-foreground">L{l}</span>
              {[1, 2, 3, 4, 5].map((im) => {
                const cell = matrix.cells.find((c) => c.likelihood === l && c.impact === im);
                const count = cell?.count ?? 0;
                const intensity = Math.min(1, count / 6);
                return (
                  <div
                    key={im}
                    className="grid aspect-square place-items-center rounded-md border border-border text-xs font-semibold"
                    style={{ backgroundColor: `color-mix(in oklab, var(--color-critical) ${Math.round(intensity * 60)}%, transparent)` }}
                    title={`${count} investigations`}
                  >
                    {count || ""}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>
      <section className="panel space-y-3 p-4">
        <h3 className="text-sm font-semibold">Dimension scores</h3>
        {Object.entries(matrix.dimensions).map(([dim, score]) => (
          <div key={dim} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="capitalize">{dim}</span>
              <span className="font-mono">{score}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${score}%` }} />
            </div>
          </div>
        ))}
        <div className="border-t border-border pt-3">
          <p className="text-[10px] uppercase text-muted-foreground">Overall score</p>
          <p className="text-2xl font-semibold tabular-nums">{matrix.overallScore}</p>
        </div>
      </section>
    </div>
  );
}

/* --------------------------------------------------------------- knowledge */

function KnowledgeBaseTab() {
  const [search, setSearch] = useState("");
  const query = useQuery(knowledgeQuery({ search: search || undefined, pageSize: 20 }));
  return (
    <div className="space-y-3">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search OWASP, CWE, MITRE, internal policy…"
          aria-label="Search knowledge base"
          className="h-9 pl-8"
        />
      </div>
      {query.isLoading && <LoadingState label="Searching knowledge base…" />}
      {query.isError && <ErrorState onRetry={() => query.refetch()} />}
      {query.data && query.data.items.length === 0 && (
        <div className="panel p-8 text-center text-sm text-muted-foreground">No articles matched your search.</div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {query.data?.items.map((article) => (
          <article key={article.id} className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <ToneBadge tone="muted">{article.source}</ToneBadge>
              <span className="font-mono text-[10px] text-muted-foreground">{article.code}</span>
            </div>
            <h3 className="mt-2 text-sm font-semibold">{article.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{article.summary}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- reports */

function ReportsTab() {
  const query = useQuery(aiReportsQuery());
  if (query.isLoading) return <LoadingState label="Loading report catalogue…" />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {query.data?.map((report) => (
        <article key={report.id} className="panel flex flex-col gap-3 p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{report.name}</h3>
              <ToneBadge tone="muted">{report.audience}</ToneBadge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {report.schedule ?? "On demand"} · last generated {report.lastGeneratedAt ? relativeTime(report.lastGeneratedAt) : "never"}
            </p>
          </div>
          <ul className="space-y-1 text-[11px] text-muted-foreground">
            {report.sections.map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span className="size-1 rounded-full bg-muted-foreground" /> {s}
              </li>
            ))}
          </ul>
          <Button
            size="sm"
            variant="outline"
            className="mt-auto"
            onClick={() =>
              aiReportService
                .generate(report.id, report.formats[0] ?? ExportFormat.Pdf)
                .then(() => toast.success(`${report.name} generated.`))
                .catch(() => toast.error("Could not generate report"))
            }
          >
            <FileBarChart className="size-3.5" /> Generate
          </Button>
        </article>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- settings */

const settingsSchema = z.object({
  minConfidence: z.number().min(0).max(100),
  autoApproveConfidence: z.number().min(0).max(100),
  criticalRiskScore: z.number().min(0).max(100),
  highRiskScore: z.number().min(0).max(100),
});
type SettingsForm = z.infer<typeof settingsSchema>;

function SettingsTab() {
  const query = useQuery(aiSettingsQuery());
  const client = useQueryClient();

  if (query.isLoading) return <LoadingState label="Loading AI settings…" />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const settings = query.data;
  if (!settings) return null;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="panel p-4">
        <h3 className="mb-3 text-sm font-semibold">Confidence &amp; risk thresholds</h3>
        <FormShell<SettingsForm>
          schema={settingsSchema}
          defaultValues={settings.thresholds}
          successMessage="Thresholds updated"
          onSubmit={async (values) => {
            await aiSettingsService.updateThresholds(values);
            client.invalidateQueries({ queryKey: ["ai-security", "settings"] });
          }}
        >
          {(form) => (
            <div className="space-y-5">
              {(
                [
                  ["minConfidence", "Minimum confidence to surface a finding"],
                  ["autoApproveConfidence", "Confidence required for auto-approval"],
                  ["criticalRiskScore", "Critical risk score threshold"],
                  ["highRiskScore", "High risk score threshold"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor={field}>{label}</Label>
                    <span className="font-mono">{form.watch(field)}</span>
                  </div>
                  <Slider
                    id={field}
                    value={[form.watch(field)]}
                    max={100}
                    step={1}
                    onValueChange={([v]) => form.setValue(field, v, { shouldDirty: true, shouldValidate: true })}
                    aria-label={label}
                  />
                </div>
              ))}
            </div>
          )}
        </FormShell>
      </section>

      <section className="panel p-4">
        <h3 className="mb-3 text-sm font-semibold">Model providers</h3>
        <ul className="space-y-3">
          {settings.providers.map((provider) => (
            <li key={provider.id} className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{provider.name}</p>
                <p className="truncate text-[10px] text-muted-foreground">{provider.vendor} · {provider.model}</p>
              </div>
              <Switch
                checked={provider.enabled}
                aria-label={`Toggle ${provider.name}`}
                onCheckedChange={(enabled) =>
                  aiSettingsService
                    .toggleProvider(provider.id, enabled)
                    .then(() => {
                      client.invalidateQueries({ queryKey: ["ai-security", "settings"] });
                      toast.success(`${provider.name} ${enabled ? "enabled" : "disabled"}`);
                    })
                    .catch(() => toast.error("Could not update provider"))
                }
              />
            </li>
          ))}
        </ul>

        <h3 className="mb-3 mt-5 text-sm font-semibold">Notification rules</h3>
        <ul className="space-y-3">
          {settings.notificationRules.map((rule) => (
            <li key={rule.id} className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{titleCase(rule.event)}</p>
                <p className="truncate text-[10px] text-muted-foreground">{rule.channels.join(", ")}</p>
              </div>
              <Switch
                checked={rule.enabled}
                aria-label={`Toggle ${rule.event}`}
                onCheckedChange={(enabled) =>
                  aiSettingsService
                    .toggleNotificationRule(rule.id, enabled)
                    .then(() => client.invalidateQueries({ queryKey: ["ai-security", "settings"] }))
                    .catch(() => toast.error("Could not update notification rule"))
                }
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------- page */

const ranges = ["7d", "30d", "90d"] as const;

export function AiAnalysisPage() {
  const [range, setRange] = useState<(typeof ranges)[number]>("30d");
  const overview = useQuery(aiOverviewQuery(range));

  return (
    <ManagementLayout
      title="AI Analysis"
      description="AI reasoning over findings: root cause, exploitability, attack chains and business impact."
      actions={
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-border p-0.5">
            {ranges.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  range === r ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => overview.refetch()} aria-label="Refresh AI overview">
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {overview.isLoading
          ? Array.from({ length: 8 }, (_, i) => <MetricCardSkeleton key={i} />)
          : overview.isError
            ? <ErrorState onRetry={() => overview.refetch()} className="col-span-full" />
            : overview.data?.metrics.map((m) => <MetricCard key={m.id} metric={m} />)}
      </div>

      {overview.data && (
        <section className="panel p-4">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Recent AI activity</h2>
          </div>
          <ul className="divide-y divide-border">
            {overview.data.recentActivity.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <span className="truncate">
                  <span className="font-medium text-foreground">{a.actor}</span>{" "}
                  <span className="text-muted-foreground">{a.action}</span>{" "}
                  <span className="font-mono text-foreground">{a.target}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">{relativeTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Tabs defaultValue="investigations">
        <TabsList className="flex-wrap">
          <TabsTrigger value="investigations"><Brain className="size-3.5" /> Investigations</TabsTrigger>
          <TabsTrigger value="threat-models"><ShieldAlert className="size-3.5" /> Threat Models</TabsTrigger>
          <TabsTrigger value="risk-matrix"><GaugeCircle className="size-3.5" /> Risk Matrix</TabsTrigger>
          <TabsTrigger value="knowledge"><BookOpen className="size-3.5" /> Knowledge Base</TabsTrigger>
          <TabsTrigger value="reports"><FileBarChart className="size-3.5" /> Reports</TabsTrigger>
          <TabsTrigger value="settings"><Settings2 className="size-3.5" /> Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="investigations" className="pt-4"><InvestigationsTab /></TabsContent>
        <TabsContent value="threat-models" className="pt-4"><ThreatModelsTab /></TabsContent>
        <TabsContent value="risk-matrix" className="pt-4"><RiskMatrixTab /></TabsContent>
        <TabsContent value="knowledge" className="pt-4"><KnowledgeBaseTab /></TabsContent>
        <TabsContent value="reports" className="pt-4"><ReportsTab /></TabsContent>
        <TabsContent value="settings" className="pt-4"><SettingsTab /></TabsContent>
      </Tabs>
    </ManagementLayout>
  );
}
