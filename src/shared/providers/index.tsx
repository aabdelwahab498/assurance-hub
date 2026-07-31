import type { ReactNode } from "react";
import { PlatformProvider } from "@/shared/contexts/platform-context";
import { bootstrapPlatformServices } from "@/services/core";

bootstrapPlatformServices();

/**
 * Single composition point for shared providers.
 * Future providers (permissions sync, realtime, i18n) mount here so no route
 * file needs to change when the platform gains a new cross-cutting concern.
 */
export function SharedProviders({ children }: { children: ReactNode }) {
  return <PlatformProvider>{children}</PlatformProvider>;
}

export { PlatformProvider };
