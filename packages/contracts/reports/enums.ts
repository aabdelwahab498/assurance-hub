/** Platform Reports — enums. */
export { ReportLanguage } from "../common";
export type ReportDirection = "rtl" | "ltr";
export type ReportModule = "release" | "automation" | "security" | "quality" | "ai-review" | "compliance" | "platform";
export type ReportStatus = "queued" | "generating" | "ready" | "failed";
export type ReportAudience = "executive" | "developer" | "qa" | "security" | "compliance" | "client";
export type ReportFrequency = "daily" | "weekly" | "monthly" | "custom";
