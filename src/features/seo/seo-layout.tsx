import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Accessibility,
  Bot,
  Braces,
  FileBarChart,
  Gauge,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Link2,
  ListChecks,
  Radar,
  Search,
  Settings2,
  Sparkles,
  Spline,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SeoNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  exact?: boolean;
  group: "Overview" | "Analysis" | "Experience" | "Visibility" | "Operations";
}

export const seoNav: SeoNavItem[] = [
  { label: "Overview", to: "/seo", icon: LayoutDashboard, exact: true, group: "Overview" },
  { label: "SEO Audits", to: "/seo/audits", icon: Layers, group: "Overview" },
  { label: "Technical SEO", to: "/seo/technical", icon: Wrench, group: "Analysis" },
  { label: "Content Intelligence", to: "/seo/content", icon: Spline, group: "Analysis" },
  { label: "AI SEO Advisor", to: "/seo/advisor", icon: Sparkles, group: "Analysis" },
  { label: "Schema Center", to: "/seo/schema", icon: Braces, group: "Analysis" },
  { label: "Core Web Vitals", to: "/seo/vitals", icon: Gauge, group: "Experience" },
  { label: "Performance", to: "/seo/performance", icon: Zap, group: "Experience" },
  { label: "Accessibility", to: "/seo/accessibility", icon: Accessibility, group: "Experience" },
  { label: "Media Optimization", to: "/seo/media", icon: ImageIcon, group: "Experience" },
  { label: "Internal Linking", to: "/seo/linking", icon: Link2, group: "Visibility" },
  { label: "Indexability", to: "/seo/indexability", icon: Search, group: "Visibility" },
  { label: "Crawlability", to: "/seo/crawlability", icon: Radar, group: "Visibility" },
  { label: "Search Visibility", to: "/seo/visibility", icon: TrendingUp, group: "Visibility" },
  { label: "AI Search Readiness", to: "/seo/ai-readiness", icon: Bot, group: "Visibility" },
  { label: "Competitor Analysis", to: "/seo/competitors", icon: Users, group: "Operations" },
  { label: "Optimization Tasks", to: "/seo/tasks", icon: ListChecks, group: "Operations" },
  { label: "Historical Trends", to: "/seo/trends", icon: TrendingUp, group: "Operations" },
  { label: "Reports", to: "/seo/reports", icon: FileBarChart, group: "Operations" },
  { label: "Settings", to: "/seo/settings", icon: Settings2, group: "Operations" },
];

const groups: SeoNavItem["group"][] = ["Overview", "Analysis", "Experience", "Visibility", "Operations"];

export function SeoLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (item: SeoNavItem) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));

  return (
    <div className="flex min-w-0 gap-6">
      <nav aria-label="SEO module" className="sticky top-6 hidden h-fit w-[212px] shrink-0 space-y-4 xl:block">
        {groups.map((group) => (
          <div key={group}>
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {group}
            </p>
            <div className="space-y-0.5">
              {seoNav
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
          {seoNav.map((item) => (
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
