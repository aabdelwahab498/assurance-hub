import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { PageState, StatisticCard } from "@/shared/components";
import { Permission } from "@/shared/enums";
import { teamGroupsQuery } from "../queries";

export function TeamsPage() {
  const query = useQuery(teamGroupsQuery());
  return (
    <PageState
      permission={Permission.TeamManage}
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      isEmpty={!query.isLoading && (query.data?.length ?? 0) === 0}
      emptyTitle="No teams yet"
      emptyDescription="Create a team to group members by function or project."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(query.data ?? []).map((group) => (
          <div key={group.id} className="panel space-y-3 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">{group.name}</p>
              <Users className="size-4 text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground">{group.description}</p>
            <StatisticCard label="Members" value={group.memberCount} />
          </div>
        ))}
      </div>
    </PageState>
  );
}
