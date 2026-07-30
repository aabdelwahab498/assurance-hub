import { useCallback } from "react";
import { STORAGE_KEYS } from "@/shared/constants";
import { useLocalStorage } from "./use-local-storage";

export interface RecentItem {
  id: string;
  entityType: string;
  title: string;
  href: string;
  visitedAt: string;
}

/** Tracks recently visited entities for the command palette and quick nav. */
export function useRecentItems(limit = 8) {
  const { value, setValue, hydrated } = useLocalStorage<RecentItem[]>(STORAGE_KEYS.recentItems, []);

  const track = useCallback(
    (item: Omit<RecentItem, "visitedAt">) => {
      setValue((prev) =>
        [{ ...item, visitedAt: new Date().toISOString() }, ...prev.filter((p) => p.id !== item.id)].slice(
          0,
          limit,
        ),
      );
    },
    [setValue, limit],
  );

  return { items: hydrated ? value : [], track, clear: () => setValue([]) } as const;
}
