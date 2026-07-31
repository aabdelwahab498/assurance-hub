import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DataGrid, PageState, ToneBadge, type DataGridColumn } from "@/shared/components";
import { useLocalStorage } from "@/shared/hooks";
import { Permission } from "@/shared/enums";
import { downloadBlob, toCsvBlob } from "@/shared/utils/file";
import { formatDateTime, initials, relativeTime } from "@/shared/utils/format";
import type { SortDirection } from "@/shared/enums";
import type { MemberActivityEntry } from "@/services/team/types";
import { recentActivityQuery, membersQuery } from "../queries";

export function ActivityPage() {
  const query = useQuery(recentActivityQuery(300));
  const membersLookup = useQuery(membersQuery({ page: 1, pageSize: 500 }));

  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const { value: hiddenColumns, setValue: setHiddenColumns } = useLocalStorage<string[]>("table.team.activity.hidden", []);

  useEffect(() => {
    setPage(1);
  }, [search, actionFilter, pageSize]);

  const memberById = useMemo(() => {
    const map = new Map<string, { name: string; email: string }>();
    (membersLookup.data?.items ?? []).forEach((m) => map.set(m.id, { name: m.name, email: m.email }));
    return map;
  }, [membersLookup.data]);

  const actionOptions = useMemo(
    () => [...new Set((query.data ?? []).map((entry) => entry.action))].sort(),
    [query.data],
  );

  const filtered = useMemo(() => {
    let rows = query.data ?? [];
    if (actionFilter !== "all") rows = rows.filter((r) => r.action === actionFilter);
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      rows = rows.filter((r) => {
        const member = memberById.get(r.memberId);
        return (
          r.action.toLowerCase().includes(term) ||
          r.detail.toLowerCase().includes(term) ||
          member?.name.toLowerCase().includes(term) ||
          member?.email.toLowerCase().includes(term)
        );
      });
    }
    const sorted = [...rows].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortBy === "member") {
        const an = memberById.get(a.memberId)?.name ?? "";
        const bn = memberById.get(b.memberId)?.name ?? "";
        return an.localeCompare(bn) * dir;
      }
      if (sortBy === "action") return a.action.localeCompare(b.action) * dir;
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    });
    return sorted;
  }, [query.data, actionFilter, search, memberById, sortBy, sortDir]);

  const total = filtered.length;
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("desc");
    }
  };

  const columns = useMemo<DataGridColumn<MemberActivityEntry>[]>(
    () => [
      {
        id: "member",
        header: "Member",
        sortKey: "member",
        cell: (row) => {
          const member = memberById.get(row.memberId);
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar className="size-7 shrink-0">
                <AvatarFallback className="text-[10px]">{initials(member?.name ?? row.memberId)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-foreground">{member?.name ?? row.memberId}</p>
                <p className="truncate text-[11px] text-muted-foreground">{member?.email ?? "—"}</p>
              </div>
            </div>
          );
        },
      },
      {
        id: "action",
        header: "Action",
        sortKey: "action",
        cell: (row) => <ToneBadge tone="info">{row.action}</ToneBadge>,
      },
      {
        id: "detail",
        header: "Detail",
        hideBelow: "md",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.detail}</span>,
      },
      {
        id: "createdAt",
        header: "When",
        sortKey: "createdAt",
        align: "right",
        cell: (row) => (
          <span className="text-xs text-muted-foreground" title={formatDateTime(row.createdAt)}>
            {relativeTime(row.createdAt)}
          </span>
        ),
      },
    ],
    [memberById],
  );

  const onExportCsv = () => {
    downloadBlob(
      toCsvBlob(
        filtered.map((row) => ({
          member: memberById.get(row.memberId)?.name ?? row.memberId,
          email: memberById.get(row.memberId)?.email ?? "",
          action: row.action,
          detail: row.detail,
          createdAt: row.createdAt,
        })),
        [
          { key: "member", header: "Member" },
          { key: "email", header: "Email" },
          { key: "action", header: "Action" },
          { key: "detail", header: "Detail" },
          { key: "createdAt", header: "When" },
        ],
      ),
      "team-activity.csv",
    );
  };

  return (
    <PageState
      permission={Permission.AuditRead}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      isEmpty={!query.isLoading && (query.data?.length ?? 0) === 0}
      emptyTitle="No activity recorded yet"
      emptyDescription="Member actions across the workspace will appear here."
    >
      <DataGrid
        columns={columns}
        rows={paged}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        onRetry={() => query.refetch()}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search activity by member, action or detail…"
        toolbar={
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="h-9 w-[220px] text-xs">
              <SelectValue placeholder="Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              {actionOptions.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={toggleSort}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        hiddenColumns={hiddenColumns}
        onToggleColumn={(id) =>
          setHiddenColumns(hiddenColumns.includes(id) ? hiddenColumns.filter((c) => c !== id) : [...hiddenColumns, id])
        }
        onExportCsv={onExportCsv}
        emptyTitle="No activity matches your filters"
        emptyDescription="Try adjusting the search or action filter."
      />
    </PageState>
  );
}
