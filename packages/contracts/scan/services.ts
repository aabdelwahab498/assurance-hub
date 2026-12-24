/** Scan module — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, Paginated, QueryParams } from "../common";
import type { CreateScanRequest, TriggerReverifyScanRequest } from "./dtos";
import type { ScanKind } from "./enums";
import type { Scan, ScanComparison, ScanLogLine, ScanProfile } from "./models";

export interface ScanService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/scans` */
  list(params?: QueryParams & { kind?: ScanKind }): Promise<Paginated<Scan>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/scans/{id}` */
  getById(id: ID): Promise<Scan>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/scans/queue` */
  queue(kind?: ScanKind): Promise<Scan[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/scans/{id}/logs` */
  logs(id: ID): Promise<ScanLogLine[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/scans/profiles` */
  profiles(kind?: ScanKind): Promise<ScanProfile[]>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/scans` */
  create(input: CreateScanRequest): Promise<Scan>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/scans/reverify` */
  reverify(input: TriggerReverifyScanRequest): Promise<Scan>;
  /** Requires `Permission.ExecutionCancel`. `POST /api/v1/scans/{id}/cancel` */
  cancel(id: ID): Promise<void>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/scans/{id}/retry` */
  retry(id: ID): Promise<Scan>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/scans/{id}/pause` */
  pause(id: ID): Promise<Scan>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/scans/{id}/resume` */
  resume(id: ID): Promise<Scan>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/scans/{id}/save` */
  save(id: ID, saved: boolean): Promise<Scan>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/scans/{id}/export` */
  export(id: ID, format: ExportFormat): Promise<Blob>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/scans/compare` */
  compare(baselineId: ID, candidateId: ID): Promise<ScanComparison>;
  /** Requires `Permission.ProjectDelete`. `DELETE /api/v1/scans/{id}` */
  delete(id: ID): Promise<void>;
}

/** Registry keys for the shared DI container. */
export interface ScanServiceMap {
  scanService: ScanService;
}
