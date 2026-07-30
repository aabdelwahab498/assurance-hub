import { createContext, useContext, useMemo, type ReactNode } from "react";
import { FEATURE_FLAGS, ROLE_PERMISSIONS, type FeatureFlag } from "@/shared/constants";
import { Permission, UserRole } from "@/shared/enums";

export interface PlatformContextValue {
  organizationName: string;
  workspaceName: string;
  role: UserRole;
  permissions: Permission[];
  featureFlags: Record<FeatureFlag, boolean>;
  can: (permission: Permission) => boolean;
  isEnabled: (flag: FeatureFlag) => boolean;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

/**
 * Platform-level context (org, workspace, role, feature flags).
 * Values are injected at bootstrap and later hydrated from the session API.
 */
export function PlatformProvider({
  children,
  organizationName = "Contoso Engineering",
  workspaceName = "Default Workspace",
  role = UserRole.Admin,
  featureFlags = FEATURE_FLAGS,
}: {
  children: ReactNode;
  organizationName?: string;
  workspaceName?: string;
  role?: UserRole;
  featureFlags?: Record<FeatureFlag, boolean>;
}) {
  const value = useMemo<PlatformContextValue>(() => {
    const permissions = ROLE_PERMISSIONS[role] ?? [];
    return {
      organizationName,
      workspaceName,
      role,
      permissions,
      featureFlags,
      can: (permission) => permissions.includes(permission),
      isEnabled: (flag) => Boolean(featureFlags[flag]),
    };
  }, [organizationName, workspaceName, role, featureFlags]);

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) throw new Error("usePlatform must be used within a PlatformProvider");
  return context;
}

/** Safe variant for components that may render outside the provider. */
export function usePlatformOptional() {
  return useContext(PlatformContext);
}
