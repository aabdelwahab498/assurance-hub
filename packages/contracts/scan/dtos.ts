/** Scan module — DTOs for API request/response payloads. */
import type { ExportFormat, ID } from "../common";
import type { ScanConfig } from "./models";
import type { ScanKind, ScanTargetType } from "./enums";

export interface CreateScanRequest {
  kind: ScanKind;
  name: string;
  environment: string;
  targetIds: ID[];
  config: ScanConfig;
  schedule?: string;
}

export interface ScanTargetInput {
  type: ScanTargetType;
  label: string;
  identifier: string;
}

export interface ScanExportRequest {
  id: ID;
  format: ExportFormat;
}

export interface CompareScansRequest {
  baselineId: ID;
  candidateId: ID;
}
