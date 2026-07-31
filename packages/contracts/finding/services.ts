/** Finding module — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, IssueStatus, Paginated, QueryParams } from "../common";
import type { SuppressFindingRequest, TriageFindingRequest } from "./dtos";
import type { FindingSource } from "./enums";
import type {
  Finding,
  FindingDuplicateGroup,
  FindingFacets,
  FindingSuppression,
  FindingTimelineEvent,
  FindingTriage,
  SavedFindingView,
} from "./models";

export interface FindingExplorerService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings` */
  list(params?: QueryParams & { source?: FindingSource }): Promise<Paginated<Finding>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/{id}` */
  get(id: ID): Promise<Finding>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/facets` */
  facets(source?: FindingSource): Promise<FindingFacets>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/{id}/timeline` */
  timeline(id: ID): Promise<FindingTimelineEvent[]>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/findings/bulk-status` */
  updateStatus(ids: ID[], status: IssueStatus): Promise<Finding[]>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/findings/assign` */
  assign(ids: ID[], ownerId: ID): Promise<Finding[]>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/findings/{id}/favorite` */
  toggleFavorite(id: ID): Promise<Finding>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/views` */
  savedViews(): Promise<SavedFindingView[]>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/findings/views` */
  saveView(view: Omit<SavedFindingView, "id">): Promise<SavedFindingView>;
  /** Requires `Permission.SecurityTriage`. `DELETE /api/v1/findings/views/{id}` */
  removeView(id: ID): Promise<void>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/findings/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface FindingTriageService {
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/findings/{findingId}/triage` */
  triage(input: TriageFindingRequest): Promise<FindingTriage>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/{findingId}/triage` */
  getTriage(findingId: ID): Promise<FindingTriage | undefined>;
}

export interface FindingSuppressionService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/suppressions` */
  list(params?: QueryParams): Promise<Paginated<FindingSuppression>>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/findings/suppressions` */
  create(input: SuppressFindingRequest): Promise<FindingSuppression>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/findings/suppressions/{id}/revoke` */
  revoke(id: ID): Promise<FindingSuppression>;
}

export interface FindingDedupeService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/findings/{findingId}/duplicates` */
  duplicates(findingId: ID): Promise<FindingDuplicateGroup | undefined>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/findings/merge` */
  merge(primaryFindingId: ID, duplicateIds: ID[]): Promise<Finding>;
}

/** Registry keys for the shared DI container. */
export interface FindingServiceMap {
  findingExplorerService: FindingExplorerService;
  findingTriageService: FindingTriageService;
  findingSuppressionService: FindingSuppressionService;
  findingDedupeService: FindingDedupeService;
}
