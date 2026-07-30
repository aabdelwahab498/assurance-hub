import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, Download, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataGrid } from "../components/data-grid";
import type { DataGridColumn } from "../components/data-grid";
import { PriorityPill, ResultPill } from "../components/pills";
import { casesQuery } from "../queries";
import { testCaseService } from "@/services/automation";
import type { TestCase } from "@/services/automation/types";
import { downloadBlob, formatSeconds, relativeTime, titleCase } from "../lib/format";

const PAGE_SIZE = 10;

export function TestCasesPage({ suiteId }: { suiteId?: string }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");
  const [automation, setAutomation] = useState("all");
  const [result, setResult] = useState("all");
  const [sortBy, setSortBy] = useState("key");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  const params = {
    search,
    page,
    pageSize: PAGE_SIZE,
    sortBy,
    sortDir,
    filters: {
      priority,
      automationStatus: automation,
      lastResult: result,
      suiteId: suiteId ?? "all",
    },
  };
  const { data, isPending, isError, refetch } = useQuery(casesQuery(params));

  const toggleSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const columns: DataGridColumn<TestCase>[] = [
    {
      id: "title",
      header: "Test case",
      sortKey: "title",
      cell: (c) => (
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{c.key}</span>
            <span className="truncate text-sm font-medium text-foreground">{c.title}</span>
            {c.flaky && (
              <span className="shrink-0 rounded border border-medium/40 bg-medium/10 px-1 font-mono text-[10px] text-medium">
                flaky
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {c.module} · {c.feature} · {c.steps.length} steps
          </p>
        </div>
      ),
    },
    { id: "priority", header: "Priority", sortKey: "priority", cell: (c) => <PriorityPill priority={c.priority} /> },
    {
      id: "automation",
      header: "Automation",
      sortKey: "automationStatus",
      hideBelow: "lg",
      cell: (c) => (
        <Badge variant="outline" className="capitalize">
          {c.automationStatus.replace("-", " ")}
        </Badge>
      ),
    },
    {
      id: "category",
      header: "Category",
      sortKey: "category",
      hideBelow: "xl",
      cell: (c) => <span className="text-sm text-muted-foreground">{c.category}</span>,
    },
    { id: "result", header: "Last result", sortKey: "lastResult", cell: (c) => <ResultPill status={c.lastResult} /> },
    {
      id: "duration",
      header: "Est.",
      sortKey: "estimatedDurationSeconds",
      align: "right",
      hideBelow: "md",
      cell: (c) => (
        <span className="font-mono text-xs text-muted-foreground">
          {formatSeconds(c.estimatedDurationSeconds)}
        </span>
      ),
    },
    {
      id: "owner",
      header: "Owner",
      sortKey: "owner",
      hideBelow: "xl",
      cell: (c) => <span className="whitespace-nowrap text-sm text-muted-foreground">{c.owner}</span>,
    },
    {
      id: "updated",
      header: "Updated",
      sortKey: "updatedAt",
      align: "right",
      hideBelow: "lg",
      cell: (c) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">{relativeTime(c.updatedAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Test Cases"
        description="Author, review and maintain the case library backing every automated suite."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                downloadBlob(await testCaseService.export(params), "test-cases.csv");
                toast.success("Test cases exported as CSV");
              }}
            >
              <Download className="size-3.5" /> Export
            </Button>
            <Button size="sm" asChild>
              <Link to="/automation/cases/$caseId" params={{ caseId: "new" }}>
                <Plus className="size-3.5" /> New test case
              </Link>
            </Button>
          </>
        }
      />

      <DataGrid
        columns={columns}
        rows={data?.items}
        rowKey={(c) => c.id}
        isLoading={isPending}
        isError={isError}
        onRetry={() => refetch()}
        emptyTitle="No test cases found"
        emptyDescription="Adjust the filters, or author a new case in the visual builder."
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search cases, modules, tags…"
        toolbar={
          <>
            {[
              { value: priority, set: setPriority, label: "Priority", options: ["critical", "high", "medium", "low"] },
              { value: automation, set: setAutomation, label: "Automation", options: ["automated", "semi-automated", "manual", "not-automated"] },
              { value: result, set: setResult, label: "Result", options: ["passed", "failed", "blocked", "skipped", "flaky"] },
            ].map((f) => (
              <Select
                key={f.label}
                value={f.value}
                onValueChange={(v) => {
                  f.set(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-[150px] text-xs">
                  <SelectValue placeholder={f.label} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All {f.label.toLowerCase()}</SelectItem>
                  {f.options.map((o) => (
                    <SelectItem key={o} value={o}>
                      {titleCase(o)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
          </>
        }
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={toggleSort}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                toast.success(`${ids.length} cases queued`);
                setSelected([]);
              }}
            >
              Run selected
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs text-critical"
              onClick={async () => {
                await testCaseService.remove(ids);
                toast.success(`${ids.length} cases deleted`);
                setSelected([]);
                refetch();
              }}
            >
              <Trash2 className="size-3" /> Delete
            </Button>
          </>
        )}
        page={page}
        pageSize={PAGE_SIZE}
        total={data?.total ?? 0}
        onPageChange={setPage}
        onRowClick={(c) => navigate({ to: "/automation/cases/$caseId", params: { caseId: c.id } })}
        rowActions={(c) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7" aria-label="Case actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => navigate({ to: "/automation/cases/$caseId", params: { caseId: c.id } })}
              >
                <Pencil className="size-3.5" /> Open builder
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  await testCaseService.duplicate(c.id);
                  toast.success("Test case duplicated");
                  refetch();
                }}
              >
                <Copy className="size-3.5" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-critical focus:text-critical"
                onClick={async () => {
                  await testCaseService.remove([c.id]);
                  toast.success("Test case deleted");
                  refetch();
                }}
              >
                <Trash2 className="size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />
    </div>
  );
}
