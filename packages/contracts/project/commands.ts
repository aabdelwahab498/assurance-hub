/** Project write-intent commands. */
import type { Command } from "../common/messaging";
import type { CreateProjectRequest, UpdateProjectRequest } from "./dtos";

export type CreateProjectCommand = Command<"project.create", CreateProjectRequest>;
export type UpdateProjectCommand = Command<"project.update", { projectId: string } & UpdateProjectRequest>;
export type ArchiveProjectCommand = Command<"project.archive", { projectId: string }>;

export type ProjectCommand = CreateProjectCommand | UpdateProjectCommand | ArchiveProjectCommand;
