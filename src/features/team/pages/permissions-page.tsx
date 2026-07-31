import { Fragment, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { PageState, ToneBadge } from "@/shared/components";
import { Permission, UserRole } from "@/shared/enums";
import { titleCase } from "@/shared/utils/format";
import { permissionMatrixService } from "@/services/team";
import type { RolePermissionMatrixEntry } from "@/services/team/types";
import { permissionMatrixQuery } from "../queries";

const roleOrder: UserRole[] = [
  UserRole.Owner,
  UserRole.Admin,
  UserRole.Maintainer,
  UserRole.Engineer,
  UserRole.Developer,
  UserRole.Auditor,
  UserRole.Viewer,
];

const permissionGroups: { label: string; permissions: Permission[] }[] = [
  { label: "Projects", permissions: [Permission.ProjectRead, Permission.ProjectWrite, Permission.ProjectDelete] },
  { label: "Executions", permissions: [Permission.ExecutionRun, Permission.ExecutionCancel] },
  { label: "Security & Fixes", permissions: [Permission.SecurityRead, Permission.SecurityTriage, Permission.FixApply, Permission.FixApprove] },
  { label: "Reports", permissions: [Permission.ReportRead, Permission.ReportExport] },
  { label: "Administration", permissions: [Permission.TeamManage, Permission.SettingsManage, Permission.IntegrationManage, Permission.AuditRead] },
];

function permissionLabel(permission: Permission) {
  return titleCase(permission.split(":")[1] ?? permission);
}

export function PermissionsPage() {
  const queryClient = useQueryClient();
  const query = useQuery(permissionMatrixQuery());
  const [pending, setPending] = useState<Record<string, boolean>>({});

  const toggle = useMutation({
    mutationFn: ({ role, permission, enabled }: { role: UserRole; permission: Permission; enabled: boolean }) =>
      permissionMatrixService.togglePermission(role, permission, enabled),
    onMutate: async ({ role, permission, enabled }) => {
      const cellKey = `${role}:${permission}`;
      setPending((prev) => ({ ...prev, [cellKey]: true }));
      await queryClient.cancelQueries({ queryKey: ["team", "permissions", "matrix"] });
      const previous = queryClient.getQueryData<RolePermissionMatrixEntry[]>(["team", "permissions", "matrix"]);
      queryClient.setQueryData<RolePermissionMatrixEntry[]>(["team", "permissions", "matrix"], (old) =>
        (old ?? []).map((entry) =>
          entry.role === role
            ? {
                ...entry,
                permissions: enabled
                  ? [...new Set([...entry.permissions, permission])]
                  : entry.permissions.filter((p) => p !== permission),
              }
            : entry,
        ),
      );
      return { previous, cellKey };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["team", "permissions", "matrix"], context.previous);
      toast.error(error instanceof Error ? error.message : "Failed to update permission");
    },
    onSuccess: () => toast.success("Permission updated"),
    onSettled: (_data, _error, vars) => {
      const cellKey = `${vars.role}:${vars.permission}`;
      setPending((prev) => {
        const next = { ...prev };
        delete next[cellKey];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ["team", "permissions", "matrix"] });
    },
  });

  const matrixByRole = useMemo(() => {
    const map = new Map<UserRole, Set<Permission>>();
    (query.data ?? []).forEach((entry) => map.set(entry.role, new Set(entry.permissions)));
    return map;
  }, [query.data]);

  return (
    <PageState
      permission={Permission.TeamManage}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      isEmpty={!query.isLoading && matrixByRole.size === 0}
      emptyTitle="No roles configured"
      emptyDescription="Roles and permissions will appear here once defined."
    >
      <div className="panel overflow-x-auto p-0">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="sticky left-0 z-10 bg-muted/40 px-4 py-3 text-left text-xs font-semibold text-muted-foreground">
                Permission
              </th>
              {roleOrder.map((role) => (
                <th key={role} className="px-3 py-3 text-center text-xs font-semibold text-muted-foreground">
                  <div className="flex flex-col items-center gap-1">
                    <ShieldCheck className="size-3.5 text-muted-foreground" />
                    {titleCase(role)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissionGroups.map((group) => (
              <Fragment key={group.label}>
                <tr className="border-b border-border bg-muted/20">
                  <td colSpan={roleOrder.length + 1} className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </td>
                </tr>
                {group.permissions.map((permission) => (
                  <tr key={permission} className="border-b border-border last:border-0 hover:bg-accent/40">
                    <td className="sticky left-0 z-10 bg-background px-4 py-2.5 text-xs font-medium text-foreground">
                      {permissionLabel(permission)}
                    </td>
                    {roleOrder.map((role) => {
                      const enabled = matrixByRole.get(role)?.has(permission) ?? false;
                      const cellKey = `${role}:${permission}`;
                      const isOwnerLocked = role === UserRole.Owner;
                      return (
                        <td key={role} className="px-3 py-2.5 text-center">
                          <Switch
                            checked={enabled}
                            disabled={isOwnerLocked || Boolean(pending[cellKey])}
                            aria-label={`${titleCase(role)} — ${permissionLabel(permission)}`}
                            onCheckedChange={(checked) => toggle.mutate({ role, permission, enabled: checked })}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        <ToneBadge tone="muted" className="mr-1.5 normal-case">Owner</ToneBadge>
        permissions are fixed and cannot be revoked.
      </p>
    </PageState>
  );
}
