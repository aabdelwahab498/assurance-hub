/**
 * Platform service bootstrap.
 *
 * Importing this module registers the cross-cutting adapters (notifications,
 * background jobs) into the shared service registry. Replace the adapters here
 * with HTTP implementations when the ASP.NET Core API lands.
 */
import { registerServices } from "@/shared/services";
import { notificationService, connectJobNotifications } from "./notifications";

export * from "./repository";
export * from "./jobs";
export { notificationService, pushNotification } from "./notifications";

let bootstrapped = false;

export function bootstrapPlatformServices() {
  if (bootstrapped) return;
  bootstrapped = true;
  registerServices({ notificationService });
  connectJobNotifications();
}

bootstrapPlatformServices();
