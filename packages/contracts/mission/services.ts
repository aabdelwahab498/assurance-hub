import type { ID } from "../common/primitives";
import type { ActionOutcome, Mission, SuggestedAction, WorkspaceSnapshot } from "./models";
import type { StartMissionRequest } from "./dtos";

export interface MissionService {
  /**
   * Required permission: `Permission.ExecutionRun`.
   * REST endpoint: `POST /api/v1/missions`
   */
  start(request: StartMissionRequest): Promise<Mission>;

  /**
   * Required permission: `Permission.ProjectRead`.
   * REST endpoint: `GET /api/v1/missions/{missionId}`
   */
  getById(missionId: ID): Promise<Mission>;

  /**
   * Required permission: `Permission.ExecutionCancel`.
   * REST endpoint: `POST /api/v1/missions/{missionId}/cancel`
   */
  cancel(missionId: ID): Promise<Mission>;

  /**
   * Required permission: `Permission.ProjectRead`.
   * REST endpoint: `GET /api/v1/missions/workspace-snapshot`
   */
  getWorkspaceSnapshot(workspaceId: ID): Promise<WorkspaceSnapshot>;

  /**
   * Required permission: `Permission.ProjectRead`.
   * REST endpoint: `GET /api/v1/missions/suggested-actions`
   */
  getSuggestedActions(workspaceId: ID): Promise<SuggestedAction[]>;

  /**
   * Required permission: `Permission.ExecutionRun`.
   * REST endpoint: `POST /api/v1/missions/actions/{actionId}/dispatch`
   */
  dispatchAction(actionId: ID): Promise<ActionOutcome>;
}
