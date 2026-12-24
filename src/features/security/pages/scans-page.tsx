import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Play, ScanSearch, ShieldCheck, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  DataGrid,
  Drawer,
  FilterBar,
  LogViewer,
  PropertyPanel,
  StatusBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatBytes, formatDuration, formatNumber, relativeTime, titleCase } from "@/shared/utils/format";
import { ReportLanguage } from "@/shared/enums";
import { scanService } from "@/services/security";
import type { AssetType, ScanProfile, SecurityDomain, SecurityScan, VulnRevealerMode } from "@/services/security/types";
import { scanLogsQuery, scanProfilesQuery, scanQueueQuery, scansQuery } from "../queries";
import { SeverityBar, SeverityCounts } from "../components/charts";

const statusOptions = ["queued", "running", "completed", "failed"].map((v) => ({ label: titleCase(v), value: v }));
const profileOptions = ["quick", "full", "scheduled", "custom"].map((v) => ({ label: titleCase(v), value: v }));

export function ScansPage() {
  const client = useQueryClient();
  const [openScan, setOpenScan] = useState<SecurityScan | null>(null);
  const [newScanOpen, setNewScanOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [scanName, setScanName] = useState("VulnRevealer Authorized Baseline");
  const [executionMode, setExecutionMode] = useState<VulnRevealerMode>("hybrid-safe");
  const [targetType, setTargetType] = useState<AssetType>("repository");
  const [targetIdentifier, setTargetIdentifier] = useState("./src");
  const [scopeStatement, setScopeStatement] = useState("");
  const [allowedScope, setAllowedScope] = useState("./src");
  const [reportLanguage, setReportLanguage] = useState<ReportLanguage>(ReportLanguage.Arabic);
  const [isolationMode, setIsolationMode] = useState<"restricted-subprocess" | "docker-sandbox">("restricted-subprocess");
  const [authorizationConfirmed, setAuthorizationConfirmed] = useState(false);

  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { status: "all", profile: "all" },
    defaultSortBy: "createdAt",
    defaultSortDir: "desc",
    pageSize: 10,
  });

  const query = useQuery(scansQuery(params));
  const queue = useQuery(scanQueueQuery());
  const profiles = useQuery(scanProfilesQuery());
  const logs = useQuery({ ...scanLogsQuery(openScan?.id ?? ""), enabled: Boolean(openScan) });

  async function launchVulnRevealerScan() {
    if (!authorizationConfirmed || scopeStatement.trim().length < 8) {
      toast.error("Confirm explicit target authorization and provide a scope statement first.");
      return;
    }
    setSubmitting(true);
    try {
      const isWeb = targetType === "api" || targetType === "domain" || targetType === "application";
      const scopeList = allowedScope
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const domains: SecurityDomain[] =
        executionMode === "static-code"
          ? ["secrets", "configuration", "dependency", "web"]
          : executionMode === "passive-web-api"
            ? ["web", "api", "configuration", "authentication"]
            : ["web", "api", "secrets", "configuration", "dependency"];

      await scanService.create({
        name: scanName.trim() || "VulnRevealer Scan",
        profile: executionMode === "hybrid-safe" ? "full" : "quick",
        domains,
        targetIds: [targetIdentifier.trim()],
        engine: "vulnrevealer-deterministic",
        executionMode,
        isolationMode,
        reportLanguage,
        targetInputs: [{ label: targetIdentifier.trim(), type: targetType, identifier: targetIdentifier.trim() }],
        authorization: {
          authorizedBy: "operator",
          scopeStatement: scopeStatement.trim(),
          allowedHosts: isWeb ? scopeList : [],
          allowedPaths: isWeb ? [] : scopeList,
          confirmedAt: new Date().toISOString(),
        },
      });
      await client.invalidateQueries({ queryKey: ["security", "scans"] });
      toast.success("VulnRevealer scan queued for isolated worker execution.");
      setNewScanOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not queue VulnRevealer scan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function runProfile(profile: ScanProfile) {
    setSubmitting(true);
    try {
      await scanService.create({
        name: `${profile.name} — VulnRevealer`,
        profile: profile.kind,
        domains: profile.domains,
        targetIds: ["./src"],
        engine: "vulnrevealer-deterministic",
        executionMode: "static-code",
        isolationMode: "restricted-subprocess",
        reportLanguage: ReportLanguage.Arabic,
        targetInputs: [{ label: "Workspace source", type: "repository", identifier: "./src" }],
        authorization: {
          authorizedBy: "operator",
          scopeStatement: `Authorized ${profile.name} deterministic profile run`,
          allowedHosts: [],
          allowedPaths: ["./src"],
          confirmedAt: new Date().toISOString(),
        },
      });
      await client.invalidateQueries({ queryKey: ["security", "scans"] });
      toast.success(`Profile "${profile.name}" queued on VulnRevealer.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to launch profile.");
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelScan(id: string) {
    try {
      await scanService.cancel(id);
      await client.invalidateQueries({ queryKey: ["security", "scans"] });
      toast.success("Scan cancellation requested.");
      setOpenScan(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel scan.");
    }
  }

  const columns = useMemo<DataGridColumn<SecurityScan>[]>(
    () => [
      {
        id: "name",
        header: "Scan",
        sortKey: "name",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.targets.length} targets · {row.engines.join(", ")}
            </p>
          </div>
        ),
      },
      { id: "profile", header: "Profile", sortKey: "profile", hideBelow: "md", cell: (row) => <ToneBadge tone="muted">{titleCase(row.profile)}</ToneBadge> },
      {
        id: "status",
        header: "Status",
        sortKey: "status",
        width: "170px",
        cell: (row) => (
          <div className="space-y-1">
            <StatusBadge kind="execution" status={row.status} />
            {row.status === "running" && <Progress value={row.progress} className="h-1" />}
            <p className="text-[11px] text-muted-foreground">{row.currentPhase}</p>
          </div>
        ),
      },
      {
        id: "findings",
        header: "Findings",
        width: "160px",
        hideBelow: "lg",
        cell: (row) => (
          <div className="space-y-1">
            <SeverityCounts counts={row.findings} />
            <SeverityBar counts={row.findings} />
          </div>
        ),
      },
      {
        id: "requests",
        header: "Requests",
        align: "right",
        hideBelow: "xl",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{formatNumber(row.requestsSent)}</span>,
      },
      {
        id: "duration",
        header: "Duration",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="font-mono text-xs">{row.durationMs ? formatDuration(row.durationMs) : "—"}</span>,
      },
      {
        id: "when",
        header: "Started",
        sortKey: "createdAt",
        align: "right",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.startedAt ? relativeTime(row.startedAt) : "Not started"}</span>,
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Security Scans"
      description="Configure, launch and monitor assessment runs across every security engine."
      actions={
        <Button size="sm" onClick={() => setNewScanOpen(true)}>
          <ScanSearch className="size-3.5" /> New VulnRevealer scan
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {(queue.data?.length ?? 0) > 0 && (
            <section className="panel p-4">
              <h2 className="mb-3 text-sm font-semibold">Live queue</h2>
              <ul className="space-y-3">
                {queue.data?.map((s) => (
                  <li key={s.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="truncate font-medium">{s.name}</span>
                      <StatusBadge kind="execution" status={s.status} />
                    </div>
                    <Progress value={s.progress} className="h-1.5" />
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{s.currentPhase}</span>
                      <span className="tabular-nums">{s.progress}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <DataGrid
            columns={columns}
            rows={query.data?.items}
            rowKey={(row) => row.id}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => query.refetch()}
            emptyTitle="No scans match the current filters"
            search={search.term}
            onSearchChange={search.setTerm}
            searchPlaceholder="Search scans…"
            toolbar={
              <FilterBar
                items={[
                  { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
                  { id: "profile", label: "Profile", value: String(filters.filters.profile), options: profileOptions, onChange: (v) => filters.setFilter("profile", v) },
                ]}
                onReset={filters.reset}
              />
            }
            sortBy={sorting.sortBy}
            sortDir={sorting.sortDir}
            onSortChange={sorting.toggle}
            page={pagination.page}
            pageSize={pagination.pageSize}
            total={query.data?.total ?? 0}
            onPageChange={pagination.setPage}
            onRowClick={setOpenScan}
          />
        </div>

        <aside className="space-y-4">
          <section className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">Scan profiles</h2>
            <ul className="space-y-3">
              {profiles.data?.map((p) => (
                <li key={p.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-medium">{p.name}</p>
                    <ToneBadge tone={p.enabled ? "success" : "muted"}>{p.enabled ? "Enabled" : "Disabled"}</ToneBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{p.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.domains.slice(0, 4).map((d) => (
                      <ToneBadge key={d} tone="muted">
                        {d}
                      </ToneBadge>
                    ))}
                    {p.domains.length > 4 && <ToneBadge tone="muted">+{p.domains.length - 4}</ToneBadge>}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 h-7 w-full text-xs"
                    disabled={submitting || !p.enabled}
                    onClick={() => runProfile(p)}
                  >
                    <Play className="size-3" /> Run profile
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <Drawer
        open={Boolean(openScan)}
        onOpenChange={(open) => !open && setOpenScan(null)}
        title={openScan?.name ?? ""}
        description={openScan ? `${titleCase(openScan.profile)} profile · ${openScan.engines.join(", ")}` : undefined}
        width={720}
      >
        {openScan && (
          <Tabs defaultValue="console">
            <TabsList>
              <TabsTrigger value="console">Console</TabsTrigger>
              <TabsTrigger value="targets">Targets</TabsTrigger>
              <TabsTrigger value="artifacts">Artifacts</TabsTrigger>
            </TabsList>

            <TabsContent value="console" className="space-y-3">
              <PropertyPanel
                columns={2}
                rows={[
                  { label: "Status", value: <StatusBadge kind="execution" status={openScan.status} /> },
                  { label: "Progress", value: `${openScan.progress}%` },
                  { label: "Phase", value: openScan.currentPhase },
                  { label: "Requests", value: formatNumber(openScan.requestsSent) },
                  { label: "Duration", value: openScan.durationMs ? formatDuration(openScan.durationMs) : "—" },
                  { label: "Triggered by", value: openScan.triggeredBy },
                ]}
              />
              <LogViewer
                logs={(logs.data ?? []).map((l, i) => ({
                  id: `${openScan.id}-${i}`,
                  timestamp: l.ts,
                  level: l.level,
                  source: l.source,
                  message: l.message,
                }))}
                height={360}
              />
            </TabsContent>

            <TabsContent value="targets">
              <ul className="divide-y divide-border">
                {openScan.targets.map((t) => (
                  <li key={t.assetId} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium">{t.assetName}</span>
                    <ToneBadge tone="muted">{titleCase(t.type)}</ToneBadge>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="artifacts">
              <ul className="divide-y divide-border">
                {openScan.artifacts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-mono">{a.name}</span>
                    <span className="text-muted-foreground">{formatBytes(a.sizeBytes)}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          </Tabs>
        )}
        {(openScan?.status === "running" || openScan?.status === "queued") && (
          <Button
            variant="outline"
            size="sm"
            className="mt-4 w-full text-critical"
            onClick={() => openScan && cancelScan(openScan.id)}
          >
            <Square className="size-3.5" /> Cancel scan
          </Button>
        )}
      </Drawer>

      <Drawer
        open={newScanOpen}
        onOpenChange={setNewScanOpen}
        title="New VulnRevealer Scan"
        description="100% local deterministic security engine — no external code transmission, strict authorization scope."
        width={520}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setNewScanOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={submitting || !authorizationConfirmed}
              onClick={launchVulnRevealerScan}
            >
              <ShieldCheck className="size-3.5" /> Queue scan
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="vr-scan-name" className="text-xs">Scan name</Label>
            <Input
              id="vr-scan-name"
              value={scanName}
              onChange={(e) => setScanName(e.target.value)}
              placeholder="e.g. Q4 Staging Passive & Code Baseline"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vr-mode" className="text-xs">Execution mode</Label>
              <select
                id="vr-mode"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                value={executionMode}
                onChange={(e) => {
                  const next = e.target.value as VulnRevealerMode;
                  setExecutionMode(next);
                  if (next === "passive-web-api") {
                    setTargetType("api");
                    setTargetIdentifier("https://staging.example.com");
                    setAllowedScope("staging.example.com");
                  } else if (next === "static-code") {
                    setTargetType("repository");
                    setTargetIdentifier("./src");
                    setAllowedScope("./src");
                  }
                }}
              >
                <option value="static-code">Static Code (Local Deterministic)</option>
                <option value="passive-web-api">Passive Web / API (Safe Read-Only)</option>
                <option value="hybrid-safe">Hybrid Safe (Code + Passive Web)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vr-isolation" className="text-xs">Sandbox isolation</Label>
              <select
                id="vr-isolation"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                value={isolationMode}
                onChange={(e) => setIsolationMode(e.target.value as "restricted-subprocess" | "docker-sandbox")}
              >
                <option value="restricted-subprocess">Restricted Subprocess (Local)</option>
                <option value="docker-sandbox">Docker Sandbox (Hardened)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vr-target-type" className="text-xs">Target type</Label>
              <select
                id="vr-target-type"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as AssetType)}
              >
                <option value="repository">Local Repository</option>
                <option value="project">Local Project Path</option>
                <option value="api">Authorized API URL</option>
                <option value="application">Authorized Web App URL</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vr-report-lang" className="text-xs">Default report language</Label>
              <select
                id="vr-report-lang"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                value={reportLanguage}
                onChange={(e) => setReportLanguage(e.target.value as ReportLanguage)}
              >
                <option value="ar">العربية (RTL)</option>
                <option value="en">English (LTR)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vr-target-id" className="text-xs">Target path or URL</Label>
            <Input
              id="vr-target-id"
              value={targetIdentifier}
              onChange={(e) => setTargetIdentifier(e.target.value)}
              placeholder="./src or https://staging.example.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vr-allowlist" className="text-xs">Authorized hosts or paths (comma-separated)</Label>
            <Input
              id="vr-allowlist"
              value={allowedScope}
              onChange={(e) => setAllowedScope(e.target.value)}
              placeholder="staging.example.com or ./src"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vr-scope-stmt" className="text-xs">Scope authorization statement</Label>
            <Input
              id="vr-scope-stmt"
              value={scopeStatement}
              onChange={(e) => setScopeStatement(e.target.value)}
              placeholder="Authorized security review under change ticket SEC-104"
            />
          </div>

          <label className="flex items-start gap-2 rounded-md border border-border p-3 text-xs">
            <Checkbox
              checked={authorizationConfirmed}
              onCheckedChange={(checked) => setAuthorizationConfirmed(Boolean(checked))}
              className="mt-0.5"
            />
            <span className="text-muted-foreground">
              I confirm this target is explicitly authorized for VulnRevealer deterministic assessment and within the stated scope.
            </span>
          </label>
        </div>
      </Drawer>
    </ManagementLayout>
  );
}
