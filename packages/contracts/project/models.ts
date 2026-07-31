/**
 * Project domain models. Derived from src/services/projectService.ts and
 * src/shared/types/domain.ts.
 */
import type { AuditableEntity, ID, ISODateString } from "../common/primitives";
import type { PlatformType, RiskLevel, Severity } from "../common/enums";
import type { PipelineStatus, ProjectMemberRole, ProjectStatus, RepositoryProvider, RepositoryVisibility } from "./enums";

export interface ProjectMember {
  id: ID;
  name: string;
  email: string;
  role: ProjectMemberRole;
}

export interface ProjectLanguage {
  name: string;
  percentage: number;
}

export interface ProjectPipeline {
  provider: string;
  status: PipelineStatus;
  lastRunAt: ISODateString;
  durationSeconds: number;
}

export interface Repository extends AuditableEntity {
  projectId: ID;
  provider: RepositoryProvider;
  name: string;
  url: string;
  defaultBranch: string;
  branches: string[];
  visibility: RepositoryVisibility;
  languages: ProjectLanguage[];
}

/** Project aggregate root. Always scoped to a workspace (tenant isolation via workspace). */
export interface Project extends AuditableEntity {
  tenantId: ID;
  workspaceId: ID;
  name: string;
  key: string;
  description: string;
  provider: RepositoryProvider;
  repositoryId?: ID;
  repositoryUrl: string;
  defaultBranch: string;
  branches: string[];
  languages: ProjectLanguage[];
  framework: string;
  environment: "production" | "staging" | "development";
  environmentIds: ID[];
  platform: PlatformType;
  pipeline: ProjectPipeline;
  tags: string[];
  ownerId?: ID;
  members: ProjectMember[];
  qualityScore: number;
  securityScore: number;
  coverage: number;
  riskLevel: RiskLevel;
  openFindings: Record<Severity, number>;
  lastScanAt?: ISODateString;
  status: ProjectStatus;
}
