import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Accessibility,
  BadgeCheck,
  ClipboardCheck,
  FileBarChart,
  FileSearch,
  GaugeCircle,
  GitCompare,
  History,
  Layers,
  Rocket,
  Search,
  Settings2,
  ShieldCheck,
  SignatureIcon,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ReleaseNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  exact?: boolean;
  group: "Overview" | "Gating" | "Validation" | "Governance";
}

export const releaseNav: ReleaseNavItem[] = [
  { label: "Readiness Overview", to: "/release", icon: Rocket, exact: true, group: "Overview" },
  { label: "Assessments", to: "/release/assessments", icon: Layers, group: "Overview" },
  { label: "Score Breakdown", to: "/release/score", icon: TrendingUp, group: "Overview" },
  { label: "Quality Gates", to: "/release/gates", icon: ShieldCheck, group: "Gating" },
  { label: "Pipeline", to: "/release/pipeline", icon: Workflow, group: "Gating" },
  { label: "Risk Assessment", to: "/release/risks", icon: Target, group: "Gating" },
  { label: "Blocking Issues", to: "/release/blocking", icon: GaugeCircle, group: "Gating" },
  { label: "Business Validation", to: "/release/business", icon: ClipboardCheck, group: "Validation" },
  { label: "Accessibility", to: "/release/accessibility", icon: Accessibility, group: "Validation" },
  { label: "Performance", to: "/release/performance", icon: GaugeCircle, group: "Validation" },
  { label: "SEO Readiness", to: "/release/seo", icon: Search, group: "Validation" },
  { label: "Compliance", to: "/release/compliance", icon: BadgeCheck, group: "Validation" },
  { label: "Approvals", to: "/release/approvals", icon: SignatureIcon, group: "Governance" },
  { label: "Deployment Checklist", to: "/release/checklist", icon: ClipboardCheck, group: "Governance" },
  { label: "Certificate", to: "/release/certificate", icon: BadgeCheck, group: "Governance" },
  { label: "Evidence", to: "/release/evidence", icon: FileSearch, group: "Governance" },
  { label: "Release History", to: "/release/history", icon: History, group: "Governance" },
  { label: "Version Compare", to: "/release/compare", icon: GitCompare, group: "Governance" },
  { label: "Reports", to: "/release/reports", icon: FileBarChart, group: "Governance" },
  { label: "Policies", to: "/release/policies", icon: Settings2, group: "Governance" },
  { label: "Settings", to: "/release/settings", icon: SlidersHorizontal, group: "Governance" },
];

const groups: ReleaseNavItem["group"][] = ["Overview", "Gating", "Validation", "Governance"];

export function ReleaseLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (item: ReleaseNavItem) =>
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
              {releaseNav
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
          {releaseNav.map((item) => (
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
