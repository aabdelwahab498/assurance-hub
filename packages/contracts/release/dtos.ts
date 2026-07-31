/** Release Readiness Center — DTOs for facets, exports and progress payloads. */
import type { ExportFormat, ID } from "../common";
import type { CheckStatus, ReleaseDimension } from "./enums";

export interface AssessmentFacets {
  statuses: { value: string; count: number }[];
  types: { value: string; count: number }[];
}

export interface ExportRequestDto {
  format: ExportFormat;
}

export interface DeploymentChecklistProgressDto {
  completed: number;
  total: number;
  blocking: number;
}

export interface RiskDistributionEntryDto {
  level: string;
  count: number;
}

export interface DimensionOverrideDto {
  overrides: Partial<Record<ReleaseDimension, number>>;
}

export interface GateOverrideRequestDto {
  gateId: ID;
  justification: string;
}

export interface ChecklistToggleDto {
  itemId: ID;
  status: CheckStatus;
}
