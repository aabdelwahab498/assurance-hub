/**
 * Platform Settings — local service adapters.
 * Each adapter satisfies a contract from `./types` via the shared `request()` transport.
 */
import { applyQuery, paginateItems } from "../core/repository";
import { request } from "../http";
import * as db from "./dataset";
import type {
  ApiKey,
  ApiKeyDraft,
  ApiKeyService,
  ApprovalRequest,
  AuditLogService,
  BackupRecord,
  BackupService,
  FeatureFlagService,
  FeatureFlagSetting,
  IntegrationSettingsService,
  NotificationChannel,
  NotificationMatrixEntry,
  NotificationSettingsService,
  OrganizationProfile,
  OrganizationService,
  PreferencesService,
  PreferencesSettings,
  SecuritySettings,
  SecuritySettingsService,
  SettingApprovalService,
  SubscriptionPlan,
  SubscriptionService,
  Tenant,
  TenantService,
  UsageQuota,
  UsageQuotaService,
} from "./types";
import type { Integration } from "@/shared/types";

let organization: OrganizationProfile = { ...db.organizationProfile };
let preferences: PreferencesSettings = { ...db.preferences };
let notificationMatrix: NotificationMatrixEntry[] = db.notificationMatrix.map((e) => ({
  ...e,
  channels: { ...e.channels },
}));
let integrations: Integration[] = [...db.integrations];
let apiKeys: ApiKey[] = [...db.apiKeys];
let securitySettings: SecuritySettings = { ...db.securitySettings, ipAllowlist: [...db.securitySettings.ipAllowlist] };
let subscription: SubscriptionPlan = { ...db.subscriptionPlan };
let usageQuotas: UsageQuota[] = db.usageQuotas.map((q) => ({ ...q }));
let featureFlags: FeatureFlagSetting[] = db.featureFlags.map((f) => ({ ...f }));
let tenants: Tenant[] = [...db.tenants];
let backups: BackupRecord[] = [...db.backups];
let approvals: ApprovalRequest[] = [...db.approvalRequests];

function nextKeySecret(prefix: string) {
  const raw = Math.random().toString(36).slice(2, 10);
  return { prefix: `${prefix}_${raw.slice(0, 4)}`, secret: `${prefix}_${raw}${Date.now().toString(36)}` };
}

export const organizationService: OrganizationService = {
  get: () => request("/settings/organization", () => organization),
  update: (patch) =>
    request("/settings/organization", () => {
      organization = { ...organization, ...patch };
      return organization;
    }),
};

export const preferencesService: PreferencesService = {
  get: () => request("/settings/preferences", () => preferences),
  update: (patch) =>
    request("/settings/preferences", () => {
      preferences = { ...preferences, ...patch };
      return preferences;
    }),
};

export const notificationSettingsService: NotificationSettingsService = {
  matrix: () => request("/settings/notifications", () => notificationMatrix),
  toggle: (event, channel, enabled) =>
    request("/settings/notifications/toggle", () => {
      let updated: NotificationMatrixEntry | undefined;
      notificationMatrix = notificationMatrix.map((entry) => {
        if (entry.event !== event) return entry;
        updated = { ...entry, channels: { ...entry.channels, [channel]: enabled } };
        return updated;
      });
      if (!updated) throw new Error(`Notification event "${event}" was not found.`);
      return updated;
    }),
};

export const integrationSettingsService: IntegrationSettingsService = {
  list: () => request("/settings/integrations", () => integrations),
  connect: (id) =>
    request(`/settings/integrations/${id}/connect`, () => {
      let updated: Integration | undefined;
      integrations = integrations.map((i) => {
        if (i.id !== id) return i;
        updated = { ...i, connected: true, health: "healthy", lastSyncAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        return updated;
      });
      if (!updated) throw new Error(`Integration "${id}" was not found.`);
      return updated;
    }),
  disconnect: (id) =>
    request(`/settings/integrations/${id}/disconnect`, () => {
      let updated: Integration | undefined;
      integrations = integrations.map((i) => {
        if (i.id !== id) return i;
        updated = { ...i, connected: false, updatedAt: new Date().toISOString() };
        return updated;
      });
      if (!updated) throw new Error(`Integration "${id}" was not found.`);
      return updated;
    }),
};

export const apiKeyService: ApiKeyService = {
  list: () => request("/settings/api-keys", () => apiKeys),
  create: (draft: ApiKeyDraft) =>
    request("/settings/api-keys", () => {
      const { prefix, secret } = nextKeySecret("sk_live");
      const key: ApiKey = {
        id: `key-${Date.now().toString(36)}`,
        name: draft.name,
        prefix,
        scopes: draft.scopes,
        createdAt: new Date().toISOString(),
        revoked: false,
      };
      apiKeys = [key, ...apiKeys];
      return { key, secret };
    }),
  rotate: (id) =>
    request(`/settings/api-keys/${id}/rotate`, () => {
      const { prefix, secret } = nextKeySecret("sk_live");
      let updated: ApiKey | undefined;
      apiKeys = apiKeys.map((k) => {
        if (k.id !== id) return k;
        updated = { ...k, prefix, createdAt: new Date().toISOString(), lastUsedAt: undefined, revoked: false };
        return updated;
      });
      if (!updated) throw new Error(`API key "${id}" was not found.`);
      return { key: updated, secret };
    }),
  revoke: (id) =>
    request(`/settings/api-keys/${id}/revoke`, () => {
      let found = false;
      apiKeys = apiKeys.map((k) => {
        if (k.id !== id) return k;
        found = true;
        return { ...k, revoked: true };
      });
      if (!found) throw new Error(`API key "${id}" was not found.`);
    }),
};

export const auditLogService: AuditLogService = {
  list: (params = {}) =>
    request("/settings/audit-log", () => {
      const filtered = applyQuery(db.auditLog, params, ["actorName", "action", "entityType", "ipAddress"], ["outcome", "entityType"]);
      return paginateItems(filtered, params, 20);
    }),
};

export const securitySettingsService: SecuritySettingsService = {
  get: () => request("/settings/security", () => securitySettings),
  update: (patch) =>
    request("/settings/security", () => {
      securitySettings = { ...securitySettings, ...patch };
      return securitySettings;
    }),
};

export const subscriptionService: SubscriptionService = {
  get: () => request("/settings/subscription", () => subscription),
  changeTier: (tier) =>
    request("/settings/subscription/tier", () => {
      subscription = { ...subscription, tier, status: "active" };
      return subscription;
    }),
  changeBillingCycle: (cycle) =>
    request("/settings/subscription/billing-cycle", () => {
      subscription = { ...subscription, billingCycle: cycle };
      return subscription;
    }),
};

export const usageQuotaService: UsageQuotaService = {
  list: () => request("/settings/quotas", () => usageQuotas),
  updateLimit: (id, limit) =>
    request(`/settings/quotas/${id}`, () => {
      let updated: UsageQuota | undefined;
      usageQuotas = usageQuotas.map((q) => {
        if (q.id !== id) return q;
        updated = { ...q, limit };
        return updated;
      });
      if (!updated) throw new Error(`Usage quota "${id}" was not found.`);
      return updated;
    }),
};

export const featureFlagService: FeatureFlagService = {
  list: () => request("/settings/feature-flags", () => featureFlags),
  toggle: (id, enabled) =>
    request(`/settings/feature-flags/${id}/toggle`, () => {
      let updated: FeatureFlagSetting | undefined;
      featureFlags = featureFlags.map((f) => {
        if (f.id !== id) return f;
        updated = { ...f, enabled };
        return updated;
      });
      if (!updated) throw new Error(`Feature flag "${id}" was not found.`);
      return updated;
    }),
  setRollout: (id, percent) =>
    request(`/settings/feature-flags/${id}/rollout`, () => {
      let updated: FeatureFlagSetting | undefined;
      featureFlags = featureFlags.map((f) => {
        if (f.id !== id) return f;
        updated = { ...f, rolloutPercent: percent, enabled: percent > 0 ? f.enabled : false };
        return updated;
      });
      if (!updated) throw new Error(`Feature flag "${id}" was not found.`);
      return updated;
    }),
};

export const tenantService: TenantService = {
  list: (params = {}) =>
    request("/settings/tenants", () => {
      const filtered = applyQuery(tenants, params, ["name", "region"], ["plan", "status"]);
      return paginateItems(filtered, params, 10);
    }),
  suspend: (id) =>
    request(`/settings/tenants/${id}/suspend`, () => {
      let updated: Tenant | undefined;
      tenants = tenants.map((t) => {
        if (t.id !== id) return t;
        updated = { ...t, status: "suspended" };
        return updated;
      });
      if (!updated) throw new Error(`Tenant "${id}" was not found.`);
      return updated;
    }),
  activate: (id) =>
    request(`/settings/tenants/${id}/activate`, () => {
      let updated: Tenant | undefined;
      tenants = tenants.map((t) => {
        if (t.id !== id) return t;
        updated = { ...t, status: "active" };
        return updated;
      });
      if (!updated) throw new Error(`Tenant "${id}" was not found.`);
      return updated;
    }),
};

function advanceBackup(id: string) {
  setTimeout(() => {
    backups = backups.map((b) => (b.id === id ? { ...b, status: "running" } : b));
    setTimeout(() => {
      backups = backups.map((b) =>
        b.id === id
          ? { ...b, status: "completed", completedAt: new Date().toISOString(), sizeBytes: 2_400_000_000 + Math.round(Math.random() * 300_000_000) }
          : b,
      );
    }, 3200);
  }, 1600);
}

export const backupService: BackupService = {
  list: () => request("/settings/backups", () => backups),
  create: (label) =>
    request("/settings/backups", () => {
      const entry: BackupRecord = {
        id: `bkp-${Date.now().toString(36)}`,
        label,
        status: "queued",
        createdAt: new Date().toISOString(),
        triggeredBy: "You",
      };
      backups = [entry, ...backups];
      advanceBackup(entry.id);
      return entry;
    }),
  restore: (id) =>
    request(`/settings/backups/${id}/restore`, () => {
      const found = backups.find((b) => b.id === id);
      if (!found) throw new Error(`Backup "${id}" was not found.`);
      if (found.status !== "completed") throw new Error("Only completed backups can be restored.");
    }),
};

export const settingApprovalService: SettingApprovalService = {
  list: (params = {}) =>
    request("/settings/approvals", () => {
      const filtered = applyQuery(approvals, params, ["area", "summary", "requestedBy"], ["status"]);
      return paginateItems(filtered, params, 10);
    }),
  approve: (id, reason) =>
    request(`/settings/approvals/${id}/approve`, () => {
      let updated: ApprovalRequest | undefined;
      approvals = approvals.map((a) => {
        if (a.id !== id) return a;
        updated = { ...a, status: "approved", reviewedBy: "You", reviewedAt: new Date().toISOString(), reason };
        return updated;
      });
      if (!updated) throw new Error(`Approval request "${id}" was not found.`);
      return updated;
    }),
  reject: (id, reason) =>
    request(`/settings/approvals/${id}/reject`, () => {
      let updated: ApprovalRequest | undefined;
      approvals = approvals.map((a) => {
        if (a.id !== id) return a;
        updated = { ...a, status: "rejected", reviewedBy: "You", reviewedAt: new Date().toISOString(), reason };
        return updated;
      });
      if (!updated) throw new Error(`Approval request "${id}" was not found.`);
      return updated;
    }),
};

export * from "./types";
