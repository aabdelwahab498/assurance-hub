import {
  Bot,
  Boxes,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  Rocket,
  Search,
  Sparkle,
  Stethoscope,
  Settings,
  ShieldCheck,
  FileBarChart,
  Users,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  volume: number;
  shortcut?: string;
}

export const navItems: NavItem[] = [
  { label: "Home", to: "/", icon: Sparkle, volume: 1, shortcut: "G H" },
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, volume: 1, shortcut: "G D" },
  { label: "Projects", to: "/projects", icon: Boxes, volume: 1, shortcut: "G P" },
  { label: "Automation", to: "/automation", icon: FlaskConical, volume: 2 },
  { label: "Security", to: "/security", icon: ShieldCheck, volume: 3 },
  { label: "Quality", to: "/quality", icon: Gauge, volume: 4 },
  { label: "AI Analysis", to: "/ai-analysis", icon: Bot, volume: 4 },
  { label: "Fix Center", to: "/fix-center", icon: Wrench, volume: 4 },
  { label: "Remediation", to: "/remediation", icon: Stethoscope, volume: 5 },
  { label: "SEO Intelligence", to: "/seo", icon: Search, volume: 4 },
  { label: "Release", to: "/release", icon: Rocket, volume: 5 },
  { label: "Reports", to: "/reports", icon: FileBarChart, volume: 5 },
  { label: "Team", to: "/team", icon: Users, volume: 5 },
  { label: "Settings", to: "/settings", icon: Settings, volume: 5 },
];
