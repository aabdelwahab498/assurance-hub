import { useState } from "react";
import type { ComponentType } from "react";
import {
  Building2,
  KeyRound,
  Palette,
  Bell,
  ShieldCheck,
  Plug,
  SlidersHorizontal,
  DatabaseBackup,
  ClipboardCheck,
  ScrollText,
} from "lucide-react";
import { PageHeader } from "@/shared/components";
import { cn } from "@/lib/utils";
import { OrganizationPage } from "./organization-page";
import { PreferencesPage } from "./preferences-page";
import { NotificationsPage } from "./notifications-page";
import { ApiKeysPage } from "./api-keys-page";
import { SecurityPage } from "./security-page";
import { IntegrationsPage } from "./integrations-page";
import { ControlPlanePage } from "./control-plane-page";
import { BackupsPage } from "./backups-page";
import { ApprovalsPage } from "./approvals-page";
import { AuditPage } from "./audit-page";

interface SettingsSection {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  description: string;
  Component: ComponentType;
}

interface SettingsGroup {
  id: string;
  label: string;
  sections: SettingsSection[];
}

const groups: SettingsGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    sections: [
      { id: "organization", label: "Organization", icon: Building2, description: "Workspace profile, contact details and locale.", Component: OrganizationPage },
      { id: "preferences", label: "Preferences", icon: Palette, description: "Personal appearance and interface defaults.", Component: PreferencesPage },
      { id: "notifications", label: "Notifications", icon: Bell, description: "Delivery channels for platform events.", Component: NotificationsPage },
    ],
  },
  {
    id: "access",
    label: "Access",
    sections: [
      { id: "api-keys", label: "API Keys", icon: KeyRound, description: "Programmatic access credentials and scopes.", Component: ApiKeysPage },
      { id: "security", label: "Security", icon: ShieldCheck, description: "SSO, MFA, sessions and network policy.", Component: SecurityPage },
      { id: "integrations", label: "Integrations", icon: Plug, description: "Connected tools and data providers.", Component: IntegrationsPage },
    ],
  },
  {
    id: "control-plane",
    label: "Control Plane",
    sections: [
      { id: "control-plane", label: "Control Plane", icon: SlidersHorizontal, description: "Billing plan, usage quotas, feature flags and tenants.", Component: ControlPlanePage },
    ],
  },
  {
    id: "governance",
    label: "Governance",
    sections: [
      { id: "backups", label: "Backups", icon: DatabaseBackup, description: "Snapshot, restore and download workspace backups.", Component: BackupsPage },
      { id: "approvals", label: "Approvals", icon: ClipboardCheck, description: "Review pending setting-change requests.", Component: ApprovalsPage },
      { id: "audit", label: "Audit History", icon: ScrollText, description: "Full audit trail of platform activity.", Component: AuditPage },
    ],
  },
];

const allSections = groups.flatMap((g) => g.sections);

export function SettingsModule() {
  const [activeId, setActiveId] = useState(allSections[0]!.id);
  const active = allSections.find((s) => s.id === activeId) ?? allSections[0]!;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Workspace configuration, access control, control plane and governance."
      />
      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          {groups.map((group) => (
            <div key={group.id}>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.sections.map((section) => {
                  const Icon = section.icon;
                  const isActive = section.id === activeId;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveId(section.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                        isActive
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{section.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">{active.label}</h2>
            <p className="text-sm text-muted-foreground">{active.description}</p>
          </div>
          <active.Component />
        </div>
      </div>
    </div>
  );
}
