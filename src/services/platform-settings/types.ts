/**
 * Platform Settings — domain models and service contracts.
 * INTERFACES ONLY. Shaped so an ASP.NET Core API can satisfy them verbatim.
 */
import type { IntegrationCategory, NotificationType, ThemeMode } from "@/shared/enums";
import type { AuditLog, ID, ISODateString, Integration, Paginated, QueryParams } from "@/shared/types";

export interface OrganizationProfile {
  name: string;
  slug: string;
  supportEmail: string;
  website: string;
  timezone: string;
  region: string;
  description: string;
}

export interface PreferencesSettings {
  theme: ThemeMode;
  density: "comfortable" | "compact";
  language: string;
  weekStartsOn: "sunday" | "monday";
}

export type NotificationChannel = "email" | "in-app" | "slack" | "webhook";

export interface NotificationMatrixEntry {
  event: string;
  label: string;
  channels: Record<NotificationChannel, boolean>;
}

export interface ApiKey {
  id: ID;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: ISODateString;
  lastUsedAt?: ISODateString;
  revoked: boolean;
}

export interface ApiKeyDraft {
  name: string;
  scopes: string[];
}

export interface OrganizationService {
  get(): Promise<OrganizationProfile>;
  update(patch: Partial<OrganizationProfile>): Promise<OrganizationProfile>;
}

export interface PreferencesService {
  get(): Promise<PreferencesSettings>;
  update(patch: Partial<PreferencesSettings>): Promise<PreferencesSettings>;
}

export interface NotificationSettingsService {
  matrix(): Promise<NotificationMatrixEntry[]>;
  toggle(event: string, channel: NotificationChannel, enabled: boolean): Promise<NotificationMatrixEntry>;
}

export interface IntegrationSettingsService {
  list(): Promise<Integration[]>;
  connect(id: ID): Promise<Integration>;
  disconnect(id: ID): Promise<Integration>;
}

export interface ApiKeyService {
  list(): Promise<ApiKey[]>;
  create(draft: ApiKeyDraft): Promise<{ key: ApiKey; secret: string }>;
  revoke(id: ID): Promise<void>;
}

export interface AuditLogService {
  list(params?: QueryParams): Promise<Paginated<AuditLog>>;
}

export type { IntegrationCategory, NotificationType };
