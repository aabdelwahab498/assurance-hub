/**
 * Platform notification adapter.
 *
 * Satisfies the shared `NotificationService` contract with an in-memory
 * repository, and bridges background job phase changes into the notification
 * center so progress and completion surface globally.
 */
import { NotificationType } from "@/shared/enums";
import type { NotificationService } from "@/shared/services";
import type { ID, Notification, Paginated, QueryParams } from "@/shared/types";
import { sharedNotifications } from "@/shared/mocks";
import { applyQuery, paginateItems } from "./repository";
import { JobPhase, jobService, type Job } from "./jobs";

let items: Notification[] = [...sharedNotifications];
const listeners = new Set<(notification: Notification) => void>();
let preferences: Record<NotificationType, boolean> = {
  info: true,
  success: true,
  warning: true,
  error: true,
  mention: true,
  assignment: true,
  system: true,
};

let sequence = 0;

export function pushNotification(
  input: Omit<Notification, "id" | "createdAt" | "updatedAt" | "read"> & { read?: boolean },
): Notification {
  sequence += 1;
  const at = new Date().toISOString();
  const notification: Notification = {
    id: `ntf-live-${sequence}`,
    read: false,
    createdAt: at,
    updatedAt: at,
    ...input,
  };
  items = [notification, ...items];
  if (preferences[notification.type] !== false) {
    listeners.forEach((l) => l(notification));
  }
  return notification;
}

export const notificationService: NotificationService = {
  async list(params: QueryParams = {}): Promise<Paginated<Notification>> {
    await new Promise((r) => setTimeout(r, 120));
    return paginateItems(applyQuery(items, params, ["title", "body", "actorName"], ["type", "read"]), params, 50);
  },
  async unreadCount() {
    return items.filter((n) => !n.read).length;
  },
  async markRead(ids: ID[]) {
    const set = new Set(ids);
    items = items.map((n) => (set.has(n.id) ? { ...n, read: true } : n));
  },
  async markAllRead() {
    items = items.map((n) => ({ ...n, read: true }));
  },
  async dismiss(ids: ID[]) {
    const set = new Set(ids);
    items = items.filter((n) => !set.has(n.id));
  },
  subscribe(handler) {
    listeners.add(handler);
    return () => listeners.delete(handler);
  },
  async preferences() {
    return { ...preferences };
  },
  async updatePreferences(next) {
    preferences = { ...preferences, ...next };
  },
};

/** Bridge job lifecycle → notification center (idempotent per job phase). */
const announced = new Set<string>();

export function connectJobNotifications() {
  return jobService.subscribe((jobs: Job[]) => {
    for (const job of jobs) {
      const key = `${job.id}:${job.phase}`;
      if (announced.has(key)) continue;
      announced.add(key);
      if (job.phase === JobPhase.Queued) {
        pushNotification({
          type: NotificationType.Info,
          title: `${job.label} queued`,
          body: job.target ? `Target: ${job.target}` : "Waiting for an available worker.",
          href: job.href,
          entityType: "job",
          entityId: job.id,
        });
      } else if (job.phase === JobPhase.ReportReady) {
        pushNotification({
          type: NotificationType.Success,
          title: `${job.label} completed`,
          body: "Results processed and the report is ready to view.",
          href: job.href,
          entityType: "job",
          entityId: job.id,
        });
      } else if (job.phase === JobPhase.Failed) {
        pushNotification({
          type: NotificationType.Error,
          title: `${job.label} failed`,
          body: job.error ?? "The job terminated unexpectedly.",
          href: job.href,
          entityType: "job",
          entityId: job.id,
        });
      }
    }
  });
}
