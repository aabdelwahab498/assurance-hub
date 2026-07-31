import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, CheckCircle2, Trash2, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ConfirmationDialog,
  DataGrid,
  MasterDetail,
  PageState,
  PromptDialog,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { useEntityTable } from "@/shared/hooks";
import { Permission } from "@/shared/enums";
import { initials, relativeTime, titleCase } from "@/shared/utils/format";
import { teamMemberService } from "@/services/team";
import type { TeamMember } from "@/services/team/types";
import { memberFacetsQuery, teamGroupsQuery } from "../queries";
import { memberStatusTone, roleOptions } from "../member-status";
import { MemberDetailPanel } from "./member-detail-panel";

export function MembersPage() {
  const queryClient = useQueryClient();
  const [active, setActive] = useState<TeamMember | null>(null);
  const [saveViewOpen, setSaveViewOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<string[] | null>(null);

  const facets = useQuery(memberFacetsQuery());
  const groups = useQuery(teamGroupsQuery());

  const table = useEntityTable<TeamMember>({
    key: "team.members",
    fetcher: (params) => teamMemberService.list(params),
    identify: (row) => row.id,
    columns: ["name", "role", "status", "teams", "lastActive", "joined"],
    defaultSort: { field: "name", direction: "asc" },
    defaultFilters: { role: "all", status: "all", team: "all" },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["team", "members"] });

  const bulkRole = useMutation({
    mutationFn: ({ ids, role }: { ids: string[]; role: string }) =>
      teamMemberService.updateRole(ids, role as TeamMember["role"]),
    onSuccess: () => {
      toast.success("Role updated for selected members");
      table.clearSelection();
      invalidate();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update role"),
  });

  const bulkStatus = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: TeamMember["status"] }) => teamMemberService.setStatus(ids, status),
    onSuccess: (_data, vars) => {
      toast.success(vars.status === "suspended" ? "Members suspended" : "Members reactivated");
      table.clearSelection();
      invalidate();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update status"),
  });

  const bulkRemove = useMutation({
    mutationFn: (ids: string[]) => teamMemberService.remove(ids),
    onSuccess: () => {
      toast.success("Members removed");
      table.clearSelection();
      setActive(null);
      invalidate();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to remove members"),
  });

  const roleOptionsFilter = useMemo(
    () => (facets.data?.roles ?? []).map((r) => ({ label: titleCase(r.value), value: r.value })),
    [facets.data],
  );
  const statusOptionsFilter = useMemo(
    () => (facets.data?.statuses ?? []).map((s) => ({ label: titleCase(s.value), value: s.value })),
    [facets.data],
  );
  const teamOptionsFilter = useMemo(
    () => (groups.data ?? []).map((g) => ({ label: g.name, value: g.id })),
    [groups.data],
  );

  const columns = useMemo<DataGridColumn<TeamMember>[]>(
    () => [
      {
        id: "name",
        header: "Member",
        sortKey: "name",
        cell: (row) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="size-7 shrink-0">
              <AvatarFallback className="text-[10px]">{initials(row.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-foreground">{row.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{row.email}</p>
            </div>
          </div>
        ),
      },
      { id: "role", header: "Role", sortKey: "role", cell: (row) => <ToneBadge tone="muted">{titleCase(row.role)}</ToneBadge> },
      {
        id: "status",
        header: "Status",
        sortKey: "status",
        cell: (row) => <ToneBadge tone={memberStatusTone[row.status]}>{titleCase(row.status)}</ToneBadge>,
      },
      {
        id: "teams",
        header: "Teams",
        hideBelow: "md",
        cell: (row) => (
          <div className="flex flex-wrap gap-1">
            {row.teamNames.length ? (
              row.teamNames.map((t) => (
                <ToneBadge key={t} tone="muted" className="normal-case">
                  {t}
                </ToneBadge>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            )}
          </div>
        ),
      },
      {
        id: "lastActive",
        header: "Last active",
        hideBelow: "lg",
        align: "right",
        cell: (row) => (
          <span className="text-xs text-muted-foreground">{row.lastActiveAt ? relativeTime(row.lastActiveAt) : "Never"}</span>
        ),
      },
    ],
    [],
  );

  const onExport = async () => {
    const blob = await teamMemberService.export(table.params, "csv");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "team-members.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageState permission={Permission.TeamManage} isLoading={false} isError={false} skeleton="spinner">
      <MasterDetail
        hasSelection={Boolean(active)}
        className="min-h-[640px]"
        list={
          <DataGrid
            columns={columns}
            rows={table.rows}
            rowKey={(row) => row.id}
            isLoading={table.isLoading}
            isFetching={table.isFetching}
            isError={table.isError}
            onRetry={() => table.refresh()}
            emptyTitle="No members match the current filters"
            search={table.search}
            onSearchChange={table.setSearch}
            searchPlaceholder="Search members, emails, teams…"
            toolbar={
              <div className="flex flex-wrap items-center gap-2">
                <Select value={String(table.filters.role ?? "all")} onValueChange={(v) => table.setFilter("role", v)}>
                  <SelectTrigger className="h-9 w-[140px] text-xs">
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All roles</SelectItem>
                    {roleOptionsFilter.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={String(table.filters.status ?? "all")} onValueChange={(v) => table.setFilter("status", v)}>
                  <SelectTrigger className="h-9 w-[140px] text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {statusOptionsFilter.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={String(table.filters.team ?? "all")} onValueChange={(v) => table.setFilter("team", v)}>
                  <SelectTrigger className="h-9 w-[160px] text-xs">
                    <SelectValue placeholder="Team" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All teams</SelectItem>
                    {teamOptionsFilter.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {table.activeFilterCount > 0 && (
                  <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={table.resetFilters}>
                    Clear ({table.activeFilterCount})
                  </Button>
                )}
                {table.savedFilters.length > 0 && (
                  <Select onValueChange={(id) => table.applySavedFilter(table.savedFilters.find((f) => f.id === id)!)}>
                    <SelectTrigger className="h-9 w-[150px] text-xs">
                      <SelectValue placeholder="Saved views" />
                    </SelectTrigger>
                    <SelectContent>
                      {table.savedFilters.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs"
                  onClick={() => setSaveViewOpen(true)}
                >
                  Save view
                </Button>
              </div>
            }
            sortBy={table.sortBy}
            sortDir={table.sortDir}
            onSortChange={table.toggleSort}
            selectable
            selected={table.selected}
            onSelectedChange={table.setSelected}
            bulkActions={(selected) => (
              <>
                <Select onValueChange={(role) => bulkRole.mutate({ ids: selected, role })}>
                  <SelectTrigger className="h-7 w-[130px] text-xs">
                    <SelectValue placeholder="Change role…" />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => bulkStatus.mutate({ ids: selected, status: "suspended" })}
                >
                  <Ban className="size-3.5" /> Suspend
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => bulkStatus.mutate({ ids: selected, status: "active" })}
                >
                  <CheckCircle2 className="size-3.5" /> Activate
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs text-critical hover:text-critical"
                  onClick={() => setRemoveTarget(selected)}
                >
                  <Trash2 className="size-3.5" /> Remove
                </Button>
              </>
            )}
            page={table.page}
            pageSize={table.pageSize}
            total={table.total}
            onPageChange={table.setPage}
            onPageSizeChange={table.setPageSize}
            hiddenColumns={table.hiddenColumns}
            onToggleColumn={table.toggleColumn}
            onExportCsv={onExport}
            onRowClick={setActive}
            rowActions={() => <UserCog className="size-3.5 text-muted-foreground" aria-hidden />}
          />
        }
        detail={active ? <MemberDetailPanel member={active} onClose={() => setActive(null)} /> : null}
      />
      <PromptDialog
        open={saveViewOpen}
        onOpenChange={setSaveViewOpen}
        title="Save current view"
        description="Filters, sorting and visible columns are stored under this name."
        label="View name"
        placeholder="e.g. Suspended admins"
        onSubmit={(name) => table.saveCurrentFilter(name)}
      />
      <ConfirmationDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title={`Remove ${removeTarget?.length ?? 0} member(s)?`}
        description="They immediately lose workspace access. This action cannot be undone."
        confirmLabel="Remove members"
        destructive
        onConfirm={() => {
          if (removeTarget) bulkRemove.mutate(removeTarget);
          setRemoveTarget(null);
        }}
      />
    </PageState>
  );
}
