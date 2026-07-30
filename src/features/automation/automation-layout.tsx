import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Boxes,
  CalendarClock,
  ClipboardList,
  Cpu,
  FileBarChart,
  FlaskConical,
  Folder,
  Gauge,
  ListOrdered,
  Monitor,
  Package,
  Settings2,
  Smartphone,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AutomationNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  exact?: boolean;
  group: "Overview" | "Authoring" | "Execution" | "Infrastructure" | "Insights";
}

export const automationNav: AutomationNavItem[] = [
  { label: "Overview", to: "/automation", icon: Gauge, exact: true, group: "Overview" },
  { label: "Test Suites", to: "/automation/suites", icon: Boxes, group: "Authoring" },
  { label: "Test Cases", to: "/automation/cases", icon: ClipboardList, group: "Authoring" },
  { label: "Test Plans", to: "/automation/plans", icon: Folder, group: "Authoring" },
  { label: "Test Runs", to: "/automation/runs", icon: FlaskConical, group: "Execution" },
  { label: "Schedules", to: "/automation/schedules", icon: CalendarClock, group: "Execution" },
  { label: "Execution Queue", to: "/automation/queue", icon: ListOrdered, group: "Execution" },
  { label: "Environments", to: "/automation/environments", icon: Cpu, group: "Infrastructure" },
  { label: "Browsers", to: "/automation/browsers", icon: Monitor, group: "Infrastructure" },
  { label: "Devices", to: "/automation/devices", icon: Smartphone, group: "Infrastructure" },
  { label: "Artifacts", to: "/automation/artifacts", icon: Package, group: "Infrastructure" },
  { label: "AI Test Generator", to: "/automation/ai-generator", icon: Wand2, group: "Insights" },
  { label: "AI Suggestions", to: "/automation/suggestions", icon: Sparkles, group: "Insights" },
  { label: "Reports", to: "/automation/reports", icon: FileBarChart, group: "Insights" },
  { label: "Settings", to: "/automation/settings", icon: Settings2, group: "Insights" },
];

const groups: AutomationNavItem["group"][] = [
  "Overview",
  "Authoring",
  "Execution",
  "Infrastructure",
  "Insights",
];

export function AutomationLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (item: AutomationNavItem) =>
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
              {automationNav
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

      {/* Compact horizontal nav below the xl breakpoint. */}
      <div className="min-w-0 flex-1 space-y-4">
        <div className="-mx-1 flex gap-1 overflow-x-auto pb-1 xl:hidden">
          {automationNav.map((item) => (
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
