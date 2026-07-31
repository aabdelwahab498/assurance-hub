/** Project request/response DTOs. */
import type { Paginated, QueryParams } from "../common/primitives";
import type { Project } from "./models";
import type { RepositoryProvider } from "./enums";

export interface CreateProjectRequest {
  workspaceId: string;
  name: string;
  provider: RepositoryProvider;
  repositoryUrl: string;
  defaultBranch: string;
  environment: Project["environment"];
  tags?: string[];
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  tags?: string[];
  ownerId?: string;
}

export type ListProjectsResponse = Paginated<Project>;

export interface ExportProjectsRequest extends QueryParams {
  format?: "csv" | "json";
}
