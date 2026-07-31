import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Boxes,
  Bug,
  Cloud,
  Container,
  FileBarChart,
  FileSearch,
  Fingerprint,
  Globe,
  KeyRound,
  Network,
  Plug,
  Radar,
  ScanSearch,
  ScrollText,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SecurityNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  exact?: boolean;
  group: "Overview" | "Surfaces" | "Testing" | "Findings" | "Governance";
}

export const securityNav: SecurityNavItem[] = [
  { label: "SOC Overview", to: "/security", icon: ShieldAlert, exact: true, group: "Overview" },
  { label: "Asset Inventory", to: "/security/assets", icon: Boxes, group: "Overview" },
  { label: "Attack Surface", to: "/security/attack-surface", icon: Radar, group: "Overview" },
  { label: "Web Security", to: "/security/web", icon: Globe, group: "Surfaces" },
  { label: "API Security", to: "/security/api", icon: Plug, group: "Surfaces" },
  { label: "Authentication", to: "/security/authentication", icon: Fingerprint, group: "Surfaces" },
  { label: "Authorization", to: "/security/authorization", icon: ShieldCheck, group: "Surfaces" },
  { label: "Dependencies", to: "/security/dependencies", icon: Boxes, group: "Surfaces" },
  { label: "Secrets", to: "/security/secrets", icon: KeyRound, group: "Surfaces" },
  { label: "Configuration", to: "/security/configuration", icon: SlidersHorizontal, group: "Surfaces" },
  { label: "Cloud Security", to: "/security/cloud", icon: Cloud, group: "Surfaces" },
  { label: "Containers", to: "/security/containers", icon: Container, group: "Surfaces" },
  { label: "Network", to: "/security/network", icon: Network, group: "Surfaces" },
  { label: "Scans", to: "/security/scans", icon: ScanSearch, group: "Testing" },
  { label: "Vulnerabilities", to: "/security/vulnerabilities", icon: Bug, group: "Findings" },
  { label: "Remediation", to: "/security/remediation", icon: Wrench, group: "Findings" },
  { label: "Evidence", to: "/security/evidence", icon: FileSearch, group: "Findings" },
  { label: "Compliance", to: "/security/compliance", icon: ScrollText, group: "Governance" },
  { label: "Policies", to: "/security/policies", icon: Settings2, group: "Governance" },
  { label: "Exceptions", to: "/security/exceptions", icon: ShieldCheck, group: "Governance" },
  { label: "Reports", to: "/security/reports", icon: FileBarChart, group: "Governance" },
];

const groups: SecurityNavItem["group"][] = ["Overview", "Surfaces", "Testing", "Findings", "Governance"];

export function SecurityLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (item: SecurityNavItem) =>
    item.exact ? pathname === item.to : pathname.startsWith(item.to);

  return (
    <div className="flex min-w-0 gap-6">
      <nav className="sticky top-6 hidden h-fit w-[212px] shrink-0 space-y-4 xl:block">
        {groups.map((group) => (
          <div key={group}>
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {group}
            </p>
            <div className="space-y-0.5">
              {securityNav
                .filter((item) => item.group === group)
                .map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                      isActive(item)
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="min-w-0 flex-1 space-y-4">
        <div className="-mx-1 flex gap-1 overflow-x-auto pb-1 xl:hidden">
          {securityNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                isActive(item)
                  ? "border-ring/50 bg-accent text-accent-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </Link>
          ))}
        </div>
        <Outlet />
      </div>
    </div>
  );
}
