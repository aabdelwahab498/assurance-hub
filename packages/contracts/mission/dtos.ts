import type { Mission } from "./models";

export interface StartMissionRequest {
  workspaceId: string;
  projectId?: string;
  target: string;
}

export interface DispatchActionRequest {
  actionId: string;
}

export type StartMissionResponse = Mission;
