/** Scan module — DTOs for API request/response payloads. */
import type { ExportFormat, ID, ReportLanguage } from "../common";
import type { ScanAuthorizationAttestation, ScanConfig } from "./models";
import type { SandboxIsolationMode, ScanEngineKind, ScanExecutionMode, ScanKind, ScanTargetType } from "./enums";

export interface CreateScanRequest {
  kind: ScanKind;
  name: string;
  environment: string;
  targetIds: ID[];
  targets?: ScanTargetInput[];
  config: ScanConfig;
  schedule?: string;
  engine?: ScanEngineKind;
  executionMode?: ScanExecutionMode;
  isolationMode?: SandboxIsolationMode;
  reportLanguage?: ReportLanguage;
  authorization?: ScanAuthorizationAttestation;
  baselineScanId?: ID;
  reverifyFindingIds?: ID[];
}

export interface TriggerReverifyScanRequest {
  findingId: ID;
  baselineScanId?: ID;
  targetIdentifier?: string;
  authorization: ScanAuthorizationAttestation;
  reportLanguage?: ReportLanguage;
  notes?: string;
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
