import {
  Accessibility,
  Bot,
  Code2,
  FileBarChart,
  Flame,
  FlaskConical,
  Gauge,
  Globe,
  MousePointerClick,
  Network,
  Repeat,
  Rocket,
  Search,
  ShieldCheck,
  Stethoscope,
  Sparkle,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const map: Record<string, LucideIcon> = {
  Accessibility,
  Bot,
  Code2,
  FileBarChart,
  Flame,
  FlaskConical,
  Gauge,
  Globe,
  MousePointerClick,
  Network,
  Repeat,
  Rocket,
  Search,
  ShieldCheck,
  Stethoscope,
  Wrench,
};

/** Resolves a service-provided icon token to a component. */
export function homeIcon(token: string): LucideIcon {
  return map[token] ?? Sparkle;
}
