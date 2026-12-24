/**
 * Centralized application constants. No module should hardcode these values.
 */
import { BrowserType, DeviceType, Permission, UserRole } from "@/shared/enums";

export const APP_NAME = "AI Software Assurance Platform";
export const APP_SHORT_NAME = "ASAP";

export const ROUTES = {
  auth: "/auth",
  dashboard: "/",
  projects: "/projects",
  projectDetail: "/projects/$projectId",
  automation: "/automation",
  security: "/security",
  quality: "/quality",
  aiAnalysis: "/ai-analysis",
  fixCenter: "/fix-center",
  reports: "/reports",
  team: "/team",
  settings: "/settings",
} as const;
export type RouteKey = keyof typeof ROUTES;

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.Owner]: Object.values(Permission),
  [UserRole.Admin]: Object.values(Permission).filter((p) => p !== Permission.ProjectDelete),
  [UserRole.Maintainer]: [
    Permission.ProjectRead,
    Permission.ProjectWrite,
    Permission.ExecutionRun,
    Permission.ExecutionCancel,
    Permission.SecurityRead,
    Permission.SecurityTriage,
    Permission.FixApply,
    Permission.ReportRead,
    Permission.ReportExport,
  ],
  [UserRole.Engineer]: [
    Permission.ProjectRead,
    Permission.ExecutionRun,
    Permission.SecurityRead,
    Permission.FixApply,
    Permission.ReportRead,
  ],
  [UserRole.Developer]: [
    Permission.ProjectRead,
    Permission.ExecutionRun,
    Permission.SecurityRead,
    Permission.ReportRead,
  ],
  [UserRole.Auditor]: [
    Permission.ProjectRead,
    Permission.SecurityRead,
    Permission.ReportRead,
    Permission.ReportExport,
    Permission.AuditRead,
  ],
  [UserRole.Viewer]: [Permission.ProjectRead, Permission.ReportRead],
};

export const FEATURE_FLAGS = {
  aiTestGeneration: true,
  aiRemediation: true,
  complianceCenter: false,
  devopsIntegrations: true,
  liveConsoleStreaming: true,
  advancedFilters: true,
  vulnRevealerEngine: true,
} as const;
export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export const PAGINATION = {
  defaultPage: 1,
  defaultPageSize: 10,
  pageSizeOptions: [10, 25, 50, 100],
  maxPageSize: 200,
} as const;

export const DATE_FORMATS = {
  date: "MMM dd, yyyy",
  dateShort: "MMM dd",
  dateTime: "MMM dd, yyyy HH:mm",
  time: "HH:mm",
  iso: "yyyy-MM-dd",
} as const;

export const TIME_FORMATS = {
  clock24: "HH:mm:ss",
  clock12: "hh:mm a",
} as const;

export const SUPPORTED_BROWSERS: { id: BrowserType; label: string }[] = [
  { id: BrowserType.Chromium, label: "Chromium" },
  { id: BrowserType.Chrome, label: "Google Chrome" },
  { id: BrowserType.Firefox, label: "Mozilla Firefox" },
  { id: BrowserType.Webkit, label: "WebKit" },
  { id: BrowserType.Safari, label: "Safari" },
  { id: BrowserType.Edge, label: "Microsoft Edge" },
];

export const SUPPORTED_DEVICES: { id: string; label: string; type: DeviceType }[] = [
  { id: "desktop-1080", label: "Desktop 1920×1080", type: DeviceType.Desktop },
  { id: "laptop-1440", label: "Laptop 1440×900", type: DeviceType.Laptop },
  { id: "ipad-pro", label: "iPad Pro 12.9", type: DeviceType.Tablet },
  { id: "iphone-15", label: "iPhone 15 Pro", type: DeviceType.Phone },
  { id: "pixel-8", label: "Pixel 8", type: DeviceType.Phone },
  { id: "galaxy-s24", label: "Galaxy S24", type: DeviceType.Phone },
];

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
] as const;

export const STORAGE_KEYS = {
  theme: "asap.theme",
  sidebar: "asap.sidebar",
  recentItems: "asap.recent-items",
  tablePrefs: "asap.table-prefs",
  filters: "asap.filters",
} as const;

export const QUERY_KEYS = {
  projects: ["projects"] as const,
  dashboard: ["dashboard"] as const,
  automation: ["automation"] as const,
  notifications: ["notifications"] as const,
  activity: ["activity"] as const,
  audit: ["audit"] as const,
} as const;
