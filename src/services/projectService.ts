import { paginate, request } from "./http";
import { projects as dataset } from "./dataset";
import type { Paginated, Project, QueryParams } from "./types";

export interface ProjectService {
  list(params?: QueryParams): Promise<Paginated<Project>>;
  getById(id: string): Promise<Project>;
  create(input: CreateProjectInput): Promise<Project>;
  archive(id: string): Promise<void>;
  export(params?: QueryParams): Promise<Blob>;
}

export interface CreateProjectInput {
  name: string;
  provider: Project["provider"];
  repositoryUrl: string;
  defaultBranch: string;
  environment: Project["environment"];
  tags?: string[];
}

function applyQuery(items: Project[], params: QueryParams = {}) {
  let out = [...items];
  const q = params.search?.trim().toLowerCase();
  if (q) {
    out = out.filter((p) =>
      [p.name, p.key, p.description, p.framework, ...p.tags].join(" ").toLowerCase().includes(q),
    );
  }
  const provider = params.filters?.provider;
  if (provider && provider !== "all") out = out.filter((p) => p.provider === provider);
  const status = params.filters?.status;
  if (status && status !== "all") out = out.filter((p) => p.status === status);

  const sortBy = params.sortBy ?? "name";
  const dir = params.sortDir === "desc" ? -1 : 1;
  out.sort((a, b) => {
    const av = a[sortBy as keyof Project];
    const bv = b[sortBy as keyof Project];
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return String(av).localeCompare(String(bv)) * dir;
  });
  return out;
}

export const projectService: ProjectService = {
  list: (params = {}) =>
    request(`/projects`, () =>
      paginate(applyQuery(dataset, params), params.page ?? 1, params.pageSize ?? 8),
    ),
  getById: (id) =>
    request(`/projects/${id}`, () => {
      const found = dataset.find((p) => p.id === id);
      if (!found) throw new Error("Project not found");
      return found;
    }),
  create: (input) =>
    request(`/projects`, () => {
      const project: Project = {
        ...dataset[0],
        id: `prj-${input.name.toLowerCase().replace(/\s+/g, "-")}`,
        name: input.name,
        key: input.name.slice(0, 6).toUpperCase(),
        description: "Newly connected repository. First scan pending.",
        provider: input.provider,
        repositoryUrl: input.repositoryUrl,
        defaultBranch: input.defaultBranch,
        branches: [input.defaultBranch],
        environment: input.environment,
        tags: input.tags ?? [],
        status: "active",
      };
      return project;
    }),
  archive: (id) => request(`/projects/${id}/archive`, () => void id),
  export: (params = {}) =>
    request(`/projects/export`, () => {
      const rows = applyQuery(dataset, params);
      const header = "id,name,provider,environment,quality,security,coverage,status";
      const body = rows
        .map((p) =>
          [
            p.id,
            p.name,
            p.provider,
            p.environment,
            p.qualityScore,
            p.securityScore,
            p.coverage,
            p.status,
          ].join(","),
        )
        .join("\n");
      return new Blob([`${header}\n${body}`], { type: "text/csv" });
    }),
};
