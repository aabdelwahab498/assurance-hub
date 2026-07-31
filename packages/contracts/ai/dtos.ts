import type { ExportFormat, ID, QueryParams } from "../common";
import type { InvestigationStatus, DeveloperArtifactKind, ExecutiveArtifactKind } from "./enums";
export interface UpdateInvestigationStatusRequest { ids: ID[]; status: InvestigationStatus; }
export interface AssignInvestigationRequest { ids: ID[]; assignee: string; }
export interface AddInvestigationNoteRequest { id: ID; body: string; }
export interface ExportInvestigationsRequest { params: QueryParams; format: ExportFormat; }
export interface GenerateDeveloperArtifactRequest { investigationId: ID; kind: DeveloperArtifactKind; }
export interface GenerateExecutiveArtifactRequest { investigationId: ID; kind: ExecutiveArtifactKind; }
