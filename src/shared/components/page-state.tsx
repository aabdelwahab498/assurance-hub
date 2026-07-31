import { useEffect, useState, type ReactNode } from "react";
import { Lock, WifiOff } from "lucide-react";
import { EmptyState, ErrorState, LoadingState, SkeletonLoader } from "./states";
import { usePlatformOptional } from "@/shared/contexts";
import type { Permission } from "@/shared/enums";

/** Tracks browser connectivity without touching browser globals during SSR. */
export function useOnlineStatus() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return online;
}

export interface PageStateProps {
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  isEmpty?: boolean;
  onRetry?: () => void;
  /** Permission required to view the content. */
  permission?: Permission;
  skeleton?: "rows" | "spinner" | ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  children: ReactNode;
}

/**
 * Standard page/section state machine:
 * offline → permission → loading → error → empty → content.
 */
export function PageState({
  isLoading,
  isError,
  error,
  isEmpty,
  onRetry,
  permission,
  skeleton = "rows",
  emptyTitle = "Nothing to show yet",
  emptyDescription = "Once data is available for this workspace it will appear here.",
  emptyAction,
  children,
}: PageStateProps) {
  const platform = usePlatformOptional();
  const online = useOnlineStatus();

  if (!online) {
    return (
      <EmptyState
        icon={<WifiOff className="size-5" />}
        title="You are offline"
        description="Reconnect to the network to load live platform data. Cached views remain available."
      />
    );
  }

  if (permission && platform && !platform.can(permission)) {
    return (
      <EmptyState
        icon={<Lock className="size-5" />}
        title="Insufficient permissions"
        description={`Your role (${platform.role}) does not include "${permission}". Contact a workspace administrator for access.`}
      />
    );
  }

  if (isLoading) {
    if (skeleton === "spinner") return <LoadingState />;
    if (skeleton === "rows") return <SkeletonLoader rows={8} columns={6} />;
    return <>{skeleton}</>;
  }

  if (isError) {
    return (
      <ErrorState
        description={error instanceof Error ? error.message : undefined}
        onRetry={onRetry}
      />
    );
  }

  if (isEmpty) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return <>{children}</>;
}
