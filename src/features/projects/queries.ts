import { queryOptions } from "@tanstack/react-query";
import { projectService } from "@/services/projectService";
import type { QueryParams } from "@/services/types";

export const projectListQuery = (params: QueryParams) =>
  queryOptions({
    queryKey: ["projects", "list", params],
    queryFn: () => projectService.list(params),
    staleTime: 30_000,
  });

export const projectDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["projects", "detail", id],
    queryFn: () => projectService.getById(id),
    staleTime: 30_000,
  });
