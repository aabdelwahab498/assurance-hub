/**
 * Shared service contracts — INTERFACES ONLY.
 *
 * These describe the ASP.NET Core API surface the platform will consume.
 * Feature modules depend on these contracts, never on a concrete client.
 * A concrete adapter is registered at runtime through `shared/services/registry`.
 */
import type {
  Activity,
  Artifact,
  Attachment,
  AuditLog,
  Comment,
  FilterDefinition,
  FilterDescriptor,
  ID,
  Integration,
  Label,
  Notification,
  Paginated,
  QueryParams,
  SortDescriptor,
  Tag,
  Webhook,
} from "@/shared/types";
import type { ExportFormat, NotificationType } from "@/shared/enums";

export interface ActivityService {
  list(params?: QueryParams): Promise<Paginated<Activity>>;
  listForEntity(entityType: string, entityId: ID, params?: QueryParams): Promise<Paginated<Activity>>;
}

export interface NotificationService {
  list(params?: QueryParams): Promise<Paginated<Notification>>;
  unreadCount(): Promise<number>;
  markRead(ids: ID[]): Promise<void>;
  markAllRead(): Promise<void>;
  dismiss(ids: ID[]): Promise<void>;
  subscribe(handler: (notification: Notification) => void): () => void;
  preferences(): Promise<Record<NotificationType, boolean>>;
  updatePreferences(prefs: Partial<Record<NotificationType, boolean>>): Promise<void>;
}

export interface SearchResultItem {
  id: ID;
  entityType: string;
  title: string;
  subtitle?: string;
  href: string;
  score?: number;
}

export interface SearchService {
  global(term: string, limit?: number): Promise<SearchResultItem[]>;
  scoped(entityType: string, term: string, limit?: number): Promise<SearchResultItem[]>;
  suggestions(term: string): Promise<string[]>;
}

export interface AuditService {
  list(params?: QueryParams): Promise<Paginated<AuditLog>>;
  get(id: ID): Promise<AuditLog>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface SavedFilter {
  id: ID;
  name: string;
  entityType: string;
  descriptors: FilterDescriptor[];
  shared: boolean;
}

export interface FilterService {
  definitions(entityType: string): Promise<FilterDefinition[]>;
  saved(entityType: string): Promise<SavedFilter[]>;
  save(filter: Omit<SavedFilter, "id">): Promise<SavedFilter>;
  remove(id: ID): Promise<void>;
}

export interface SortingService {
  options(entityType: string): Promise<{ field: string; label: string }[]>;
  defaultSort(entityType: string): Promise<SortDescriptor>;
}

export interface PaginationService {
  defaults(entityType: string): Promise<{ page: number; pageSize: number }>;
  persist(entityType: string, pageSize: number): Promise<void>;
}

export interface ExportJob {
  id: ID;
  status: "queued" | "processing" | "ready" | "failed";
  format: ExportFormat;
  url?: string;
}

export interface ExportService {
  export(entityType: string, params: QueryParams, format: ExportFormat): Promise<Blob>;
  requestAsync(entityType: string, params: QueryParams, format: ExportFormat): Promise<ExportJob>;
  jobStatus(jobId: ID): Promise<ExportJob>;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
}

export interface UploadService {
  upload(
    file: File,
    options?: { entityType?: string; entityId?: ID; onProgress?: (p: UploadProgress) => void },
  ): Promise<Attachment>;
  uploadMany(files: File[], options?: { entityType?: string; entityId?: ID }): Promise<Attachment[]>;
  abort(uploadId: ID): Promise<void>;
}

export interface DownloadService {
  url(entityType: string, entityId: ID): Promise<string>;
  fetchBlob(url: string): Promise<Blob>;
}

export interface AttachmentService {
  list(entityType: string, entityId: ID): Promise<Attachment[]>;
  remove(ids: ID[]): Promise<void>;
  rename(id: ID, fileName: string): Promise<Attachment>;
}

export interface ArtifactService {
  list(params?: QueryParams): Promise<Paginated<Artifact>>;
  get(id: ID): Promise<Artifact>;
  remove(ids: ID[]): Promise<void>;
}

export interface TagService {
  list(scope?: string): Promise<Tag[]>;
  create(name: string, scope?: string): Promise<Tag>;
  assign(entityType: string, entityId: ID, tagIds: ID[]): Promise<void>;
  unassign(entityType: string, entityId: ID, tagIds: ID[]): Promise<void>;
}

export interface LabelService {
  list(scope?: string): Promise<Label[]>;
  create(label: Omit<Label, "id">): Promise<Label>;
  update(id: ID, label: Partial<Label>): Promise<Label>;
  remove(ids: ID[]): Promise<void>;
}

export interface HistoryEntry {
  id: ID;
  entityType: string;
  entityId: ID;
  field: string;
  previousValue?: string;
  newValue?: string;
  changedBy: string;
  changedAt: string;
}

export interface HistoryService {
  list(entityType: string, entityId: ID, params?: QueryParams): Promise<Paginated<HistoryEntry>>;
  revert(entryId: ID): Promise<void>;
}

export interface CommentService {
  list(entityType: string, entityId: ID): Promise<Comment[]>;
  create(input: {
    entityType: string;
    entityId: ID;
    body: string;
    mentions?: ID[];
    parentId?: ID;
  }): Promise<Comment>;
  update(id: ID, body: string): Promise<Comment>;
  resolve(id: ID, resolved: boolean): Promise<Comment>;
  remove(id: ID): Promise<void>;
}

export interface IntegrationService {
  list(): Promise<Integration[]>;
  connect(provider: string, payload: Record<string, unknown>): Promise<Integration>;
  disconnect(id: ID): Promise<void>;
  sync(id: ID): Promise<Integration>;
  webhooks(integrationId?: ID): Promise<Webhook[]>;
  createWebhook(input: Omit<Webhook, "id" | "createdAt" | "updatedAt">): Promise<Webhook>;
  removeWebhook(id: ID): Promise<void>;
}

/** Every shared service the platform exposes, keyed for the registry. */
export interface SharedServiceMap {
  activityService: ActivityService;
  notificationService: NotificationService;
  searchService: SearchService;
  auditService: AuditService;
  filterService: FilterService;
  sortingService: SortingService;
  paginationService: PaginationService;
  exportService: ExportService;
  uploadService: UploadService;
  downloadService: DownloadService;
  attachmentService: AttachmentService;
  artifactService: ArtifactService;
  tagService: TagService;
  labelService: LabelService;
  historyService: HistoryService;
  commentService: CommentService;
  integrationService: IntegrationService;
}
