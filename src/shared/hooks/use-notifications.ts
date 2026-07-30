import { useCallback, useEffect, useMemo, useState } from "react";
import { getService, isServiceRegistered } from "@/shared/services";
import type { Notification } from "@/shared/types";

/**
 * Reads notifications through the registered `notificationService` contract.
 * Returns an inert result when no adapter is registered yet.
 */
export function useNotifications(autoLoad = true) {
  const [items, setItems] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const available = isServiceRegistered("notificationService");

  const refresh = useCallback(async () => {
    if (!available) return;
    setIsLoading(true);
    setError(null);
    try {
      const page = await getService("notificationService").list({ page: 1, pageSize: 50 });
      setItems(page.items);
    } catch (e) {
      setError(e instanceof Error ? e : new Error("Failed to load notifications"));
    } finally {
      setIsLoading(false);
    }
  }, [available]);

  useEffect(() => {
    if (autoLoad) void refresh();
  }, [autoLoad, refresh]);

  useEffect(() => {
    if (!available) return;
    return getService("notificationService").subscribe((n) => setItems((prev) => [n, ...prev]));
  }, [available]);

  const markRead = useCallback(
    async (ids: string[]) => {
      if (!available) return;
      await getService("notificationService").markRead(ids);
      setItems((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    },
    [available],
  );

  const markAllRead = useCallback(async () => {
    if (!available) return;
    await getService("notificationService").markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [available]);

  const unreadCount = useMemo(() => items.filter((n) => !n.read).length, [items]);

  return { items, unreadCount, isLoading, error, refresh, markRead, markAllRead, available } as const;
}
