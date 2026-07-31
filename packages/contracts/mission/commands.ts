import type { Command } from "../common/messaging";
import type { DispatchActionRequest, StartMissionRequest } from "./dtos";

export type StartMissionCommand = Command<"mission.start", StartMissionRequest>;
export type CancelMissionCommand = Command<"mission.cancel", { missionId: string }>;
export type DispatchActionCommand = Command<"mission.dispatchAction", DispatchActionRequest>;
export type TogglePinnedCommand = Command<"mission.togglePinned", { id: string; pinned: boolean }>;

export type MissionCommand =
  | StartMissionCommand
  | CancelMissionCommand
  | DispatchActionCommand
  | TogglePinnedCommand;
