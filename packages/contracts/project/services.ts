/** Project service interfaces. Documentation-only — no implementations. */
import type { ID } from "../common/primitives";
import type { QueryParams } from "../common/primitives";
import type { Project } from "./models";
import type { CreateProjectRequest, ExportProjectsRequest, ListProjectsResponse, UpdateProjectRequest } from "./dtos";

export interface ProjectService {
  /**
   * Required permission: `Permission.ProjectRead`.
   * REST endpoint: `GET /api/v1/projects`
   */
  list(params?: QueryParams): Promise<ListProjectsResponse>;

  /**
   * Required permission: `Permission.ProjectRead`.
   * REST endpoint: `GET /api/v1/projects/{projectId}`
   */
  getById(projectId: ID): Promise<Project>;

  /**
   * Required permission: `Permission.ProjectWrite`.
   * REST endpoint: `POST /api/v1/projects`
   */
  create(request: CreateProjectRequest): Promise<Project>;

  /**
   * Required permission: `Permission.ProjectWrite`.
   * REST endpoint: `PATCH /api/v1/projects/{projectId}`
   */
  update(projectId: ID, request: UpdateProjectRequest): Promise<Project>;

  /**
   * Required permission: `Permission.ProjectDelete`.
   * REST endpoint: `POST /api/v1/projects/{projectId}/archive`
   */
  archive(projectId: ID): Promise<void>;

  /**
   * Required permission: `Permission.ReportExport`.
   * REST endpoint: `GET /api/v1/projects/export`
   */
  export(params?: ExportProjectsRequest): Promise<Blob>;
}
