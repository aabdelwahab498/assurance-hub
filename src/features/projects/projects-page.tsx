import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";
import { SeverityBadge, StatusDot } from "@/components/common/severity-badge";
import { projectListQuery } from "./queries";
import { ProviderIcon, providerLabels } from "./provider-icon";
import { projectService } from "@/services/projectService";
import type { Provider } from "@/services/types";

const PAGE_SIZE = 5;

export function ProjectsPage() {
  const [search, setSearch] = useState("");
  const [provider, setProvider] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const params = {
    search,
    page,
    pageSize: PAGE_SIZE,
    sortBy,
    sortDir,
    filters: { provider, status },
  };
  const { data, isPending, isError, refetch } = useQuery(projectListQuery(params));

  const toggleSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const onExport = async () => {
    const blob = await projectService.export(params);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "projects.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Projects exported as CSV");
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      <PageHeader
        title="Projects"
        description="Connected repositories across GitHub, GitLab, Azure DevOps and Bitbucket."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={onExport}>
              <Download className="size-3.5" /> Export
            </Button>
            <Button size="sm" onClick={() => toast.info("Repository connection wizard", { description: "Provider OAuth is wired in Volume 6." })}>
              <Plus className="size-3.5" /> Connect repository
            </Button>
          </>
        }
      />

      <div className="panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search projects, tags, frameworks…"
              className="h-9 pl-8"
            />
          </div>
          <Select
            value={provider}
            onValueChange={(v) => {
              setProvider(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[160px]">
              <SlidersHorizontal className="size-3.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All providers</SelectItem>
              {Object.entries(providerLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="scanning">Scanning</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isError ? (
          <ErrorState description="Projects could not be loaded." onRetry={() => refetch()} />
        ) : isPending ? (
          <LoadingRows rows={5} columns={6} />
        ) : data.items.length === 0 ? (
          <EmptyState
            title="No projects match your filters"
            description="Try clearing the search term or connecting a new repository to get started."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setProvider("all");
                  setStatus("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <button className="inline-flex items-center gap-1" onClick={() => toggleSort("name")}>
                    Project <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden md:table-cell">Provider</TableHead>
                <TableHead className="hidden lg:table-cell">Pipeline</TableHead>
                <TableHead>
                  <button
                    className="inline-flex items-center gap-1"
                    onClick={() => toggleSort("securityScore")}
                  >
                    Security <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden xl:table-cell">
                  <button
                    className="inline-flex items-center gap-1"
                    onClick={() => toggleSort("coverage")}
                  >
                    Coverage <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="hidden sm:table-cell">Open findings</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((p) => (
                <TableRow key={p.id} className="group">
                  <TableCell>
                    <Link to="/projects/$projectId" params={{ projectId: p.id }} className="block min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                          {p.name}
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {p.key}
                        </Badge>
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        {p.framework}
                        {p.tags.slice(0, 2).map((t) => (
                          <Badge key={t} variant="secondary" className="text-[10px]">
                            {t}
                          </Badge>
                        ))}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <span className="inline-flex items-center gap-1.5 text-sm">
                      <ProviderIcon provider={p.provider as Provider} className="size-3.5" />
                      {providerLabels[p.provider]}
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <StatusDot status={p.pipeline.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={p.securityScore} className="h-1.5 w-16" />
                      <span className="font-mono text-xs tabular-nums">{p.securityScore}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden font-mono text-xs tabular-nums xl:table-cell">
                    {p.coverage.toFixed(1)}%
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex flex-wrap gap-1">
                      <SeverityBadge severity="critical" count={p.openVulnerabilities.critical} />
                      <SeverityBadge severity="high" count={p.openVulnerabilities.high} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {data && data.items.length > 0 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, data.total)} of{" "}
              {data.total}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-7"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="px-2 font-mono">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="size-7"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
