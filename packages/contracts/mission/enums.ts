export { Priority } from "../common/enums";
export const MissionStatus = { Running: "running", Completed: "completed", Failed: "failed" } as const;
export type MissionStatus = (typeof MissionStatus)[keyof typeof MissionStatus];
export const MissionStageState = { Pending: "pending", Running: "running", Done: "done", Failed: "failed" } as const;
export type MissionStageState = (typeof MissionStageState)[keyof typeof MissionStageState];
export const ActionMode = { Wizard: "wizard", Launch: "launch", Resume: "resume", Navigate: "navigate" } as const;
export type ActionMode = (typeof ActionMode)[keyof typeof ActionMode];
export const ActionStatus = { Ready: "ready", Running: "running", Attention: "attention", Completed: "completed" } as const;
export type ActionStatus = (typeof ActionStatus)[keyof typeof ActionStatus];
