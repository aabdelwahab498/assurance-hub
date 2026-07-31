import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Boxes,
  BookOpen,
  Brain,
  FileBarChart,
  FileCode2,
  GitCompare,
  GitPullRequestArrow,
  History,
  Layers,
  Link2,
  ListChecks,
  Radar,
  Settings2,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Wrench,
  Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RemediationNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  exact?: boolean;
  group: "Overview" | "Analysis" | "Repair" | "Assurance" | "Governance";
}

export const remediationNav: RemediationNavItem[] = [
  { label: "Overview", to: "/remediation", icon: Layers, exact: true, group: "Overview" },
  { label: "Unified Findings", to: "/remediation/findings", icon: Boxes, group: "Overview" },
  { label: "Issue Explorer", to: "/remediation/explorer", icon: Radar, group: "Overview" },
  { label: "Root Cause Analysis", to: "/remediation/root-cause", icon: Stethoscope, group: "Analysis" },
  { label: "AI Explanations", to: "/remediation/explanations", icon: Brain, group: "Analysis" },
  { label: "Source Explorer", to: "/remediation/source", icon: FileCode2, group: "Analysis" },
  { label: "Diff Viewer", to: "/remediation/diff", icon: GitCompare, group: "Analysis" },
  { label: "Fix Workspace", to: "/remediation/fix", icon: Wrench, group: "Repair" },
  { label: "Patch Generator", to: "/remediation/patch", icon: GitPullRequestArrow, group: "Repair" },
  { label: "AI Roadmap", to: "/remediation/roadmap", icon: Sparkles, group: "Repair" },
  { label: "Verification", to: "/remediation/verification", icon: ListChecks, group: "Assurance" },
  { label: "Regression Check", to: "/remediation/regression", icon: Workflow, group: "Assurance" },
  { label: "Risk Analysis", to: "/remediation/risk", icon: ShieldAlert, group: "Assurance" },
  { label: "Impact Analysis", to: "/remediation/impact", icon: Radar, group: "Assurance" },
  { label: "Related Findings", to: "/remediation/related", icon: Link2, group: "Assurance" },
  { label: "Learning Center", to: "/remediation/learning", icon: BookOpen, group: "Governance" },
  { label: "History", to: "/remediation/history", icon: History, group: "Governance" },
  { label: "Reports", to: "/remediation/reports", icon: FileBarChart, group: "Governance" },
  { label: "Settings", to: "/remediation/settings", icon: Settings2, group: "Governance" },
];

const groups: RemediationNavItem["group"][] = ["Overview", "Analysis", "Repair", "Assurance", "Governance"];

export function RemediationLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (item: RemediationNavItem) =>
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
              {remediationNav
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
          {remediationNav.map((item) => (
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
