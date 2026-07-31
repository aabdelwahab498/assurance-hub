import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Mail, ShieldCheck, Users } from "lucide-react";
import { MetricCard, PageHeader, Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components";
import type { MetricCardModel } from "@/shared/types";
import { membersQuery, invitationsQuery, teamGroupsQuery } from "../queries";
import { MembersPage } from "./members-page";
import { TeamsPage } from "./teams-page";
import { InvitationsPage } from "./invitations-page";
import { PermissionsPage } from "./permissions-page";
import { ActivityPage } from "./activity-page";

const tabs = [
  { id: "members", label: "Members" },
  { id: "teams", label: "Teams" },
  { id: "invitations", label: "Invitations" },
  { id: "permissions", label: "Roles & Permissions" },
  { id: "activity", label: "Activity" },
] as const;

export function TeamModule() {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("members");

  const members = useQuery(membersQuery({ page: 1, pageSize: 500 }));
  const invitations = useQuery(invitationsQuery());
  const groups = useQuery(teamGroupsQuery());

  const metrics = useMemo<MetricCardModel[]>(() => {
    const total = members.data?.total ?? members.data?.items.length ?? 0;
    const active = (members.data?.items ?? []).filter((m) => m.status === "active").length;
    const pendingInvites = (invitations.data ?? []).filter((i) => i.status === "pending").length;
    const teamCount = groups.data?.length ?? 0;
    return [
      { id: "total-members", label: "Total members", value: total, unit: "count" },
      { id: "active-members", label: "Active members", value: active, unit: "count", intent: "success" },
      { id: "pending-invites", label: "Pending invitations", value: pendingInvites, unit: "count", intent: pendingInvites > 0 ? "warning" : "default" },
      { id: "teams", label: "Teams", value: teamCount, unit: "count" },
    ];
  }, [members.data, invitations.data, groups.data]);

  const icons = [Users, CheckCircle2, Mail, ShieldCheck];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Team Management"
        description="Users, roles, permissions, organizations, workspaces and audit trails."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, i) => {
          const Icon = icons[i];
          return <MetricCard key={metric.id} metric={metric} icon={<Icon className="size-4" />} />;
        })}
      </div>
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="members" className="mt-4">
          <MembersPage />
        </TabsContent>
        <TabsContent value="teams" className="mt-4">
          <TeamsPage />
        </TabsContent>
        <TabsContent value="invitations" className="mt-4">
          <InvitationsPage />
        </TabsContent>
        <TabsContent value="permissions" className="mt-4">
          <PermissionsPage />
        </TabsContent>
        <TabsContent value="activity" className="mt-4">
          <ActivityPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
