import type { Query } from "../common/messaging";

export type GetMissionQuery = Query<"mission.getById", { missionId: string }>;
export type GetWorkspaceSnapshotQuery = Query<"mission.getWorkspaceSnapshot", { workspaceId: string }>;
export type GetSuggestedActionsQuery = Query<"mission.getSuggestedActions", { workspaceId: string }>;

export type MissionQuery = GetMissionQuery | GetWorkspaceSnapshotQuery | GetSuggestedActionsQuery;
