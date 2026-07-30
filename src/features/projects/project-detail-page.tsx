import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, GitBranch, Play, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ErrorState } from "@/components/common/data-states";
import { SeverityBadge, StatusDot } from "@/components/common/severity-badge";
import { projectDetailQuery } from "./queries";
import { ProviderIcon, providerLabels } from "./provider-icon";
import type { Severity } from "@/services/types";

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const { data: project, isPending, isError, refetch } = useQuery(projectDetailQuery(projectId));

  if (isError) {
    return (
      <div className="panel mx-auto max-w-3xl">
        <ErrorState
          title="Project unavailable"
          description="This project could not be loaded or you may not have access."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="mx-auto w-full max-w-[1400px] space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link to="/projects">
          <ArrowLeft className="size-3.5" /> All projects
        </Link>
      </Button>

      <PageHeader
        title={project.name}
        description={project.description}
        meta={
          <>
            <Badge variant="outline" className="font-mono text-[10px]">
              {project.key}
            </Badge>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ProviderIcon provider={project.provider} className="size-3.5" />
              {providerLabels[project.provider]}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <GitBranch className="size-3.5" /> {project.defaultBranch}
            </span>
            <Badge variant="secondary" className="text-[10px] capitalize">
              {project.environment}
            </Badge>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href={project.repositoryUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="size-3.5" /> Repository
              </a>
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast.info("Project settings open in Volume 5")}>
              <Settings2 className="size-3.5" /> Settings
            </Button>
            <Button size="sm" onClick={() => toast.success(`Scan queued for ${project.name}`)}>
              <Play className="size-3.5" /> Run scan
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Quality score", value: `${project.qualityScore}/100`, bar: project.qualityScore },
          { label: "Security score", value: `${project.securityScore}/100`, bar: project.securityScore },
          { label: "Coverage", value: `${project.coverage.toFixed(1)}%`, bar: project.coverage },
          {
            label: "Open findings",
            value: String(
              Object.values(project.openVulnerabilities).reduce((a, b) => a + b, 0),
            ),
            bar: null,
          },
        ].map((s) => (
          <div key={s.label} className="panel p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {s.label}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">{s.value}</p>
            {s.bar !== null && <Progress value={s.bar} className="mt-3 h-1.5" />}
          </div>
        ))}
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="branches">Branches</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="panel p-4 lg:col-span-2">
            <h2 className="text-sm font-semibold">Languages</h2>
            <div className="mt-3 flex h-2 overflow-hidden rounded-full">
              {project.languages.map((l, i) => (
                <span
                  key={l.name}
                  style={{ width: `${l.percentage}%`, background: `var(--color-chart-${i + 1})` }}
                />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-4">
              {project.languages.map((l, i) => (
                <li key={l.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: `var(--color-chart-${i + 1})` }}
                  />
                  {l.name} <span className="font-mono">{l.percentage}%</span>
                </li>
              ))}
            </ul>
            <Separator className="my-4" />
            <h2 className="text-sm font-semibold">Open findings by severity</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(project.openVulnerabilities) as Severity[]).map((sev) => (
                <SeverityBadge key={sev} severity={sev} count={project.openVulnerabilities[sev]} />
              ))}
            </div>
            <Separator className="my-4" />
            <h2 className="text-sm font-semibold">Tags</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {project.tags.length ? (
                project.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="text-[10px]">
                    {t}
                  </Badge>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">No tags applied.</p>
              )}
            </div>
          </div>

          <div className="panel p-4">
            <h2 className="text-sm font-semibold">Details</h2>
            <dl className="mt-3 space-y-3 text-sm">
              {[
                ["Framework", project.framework],
                ["Environment", project.environment],
                ["Default branch", project.defaultBranch],
                ["Last scan", new Date(project.lastScanAt).toUTCString().slice(5, 22)],
                ["Status", project.status],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="truncate font-medium capitalize">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </TabsContent>

        <TabsContent value="branches" className="mt-4">
          <ul className="panel divide-y divide-border">
            {project.branches.map((b) => (
              <li key={b} className="flex items-center gap-2 px-4 py-3 text-sm">
                <GitBranch className="size-3.5 text-muted-foreground" />
                <span className="font-mono">{b}</span>
                {b === project.defaultBranch && (
                  <Badge variant="outline" className="text-[10px]">
                    default
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="members" className="mt-4">
          <ul className="panel divide-y divide-border">
            {project.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar className="size-8">
                  <AvatarFallback className="text-[11px]">
                    {m.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                </div>
                <Badge variant="secondary" className="capitalize">
                  {m.role}
                </Badge>
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="pipeline" className="mt-4">
          <div className="panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{project.pipeline.provider}</p>
                <p className="text-xs text-muted-foreground">
                  Last run {new Date(project.pipeline.lastRunAt).toUTCString().slice(5, 22)} ·{" "}
                  {Math.round(project.pipeline.durationSeconds / 60)}m
                </p>
              </div>
              <StatusDot status={project.pipeline.status} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
