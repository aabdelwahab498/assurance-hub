/** Project read-intent queries. */
import type { Query } from "../common/messaging";
import type { QueryParams } from "../common/primitives";

export type ListProjectsQuery = Query<"project.list", QueryParams>;
export type GetProjectQuery = Query<"project.getById", { projectId: string }>;

export type ProjectQuery = ListProjectsQuery | GetProjectQuery;
