/** Date, duration, byte and number formatting — the single source of truth. */
import { DATE_FORMATS } from "@/shared/constants";
import type { ISODateString } from "@/shared/types";

const toDate = (value: ISODateString | Date) => (value instanceof Date ? value : new Date(value));

export function formatDate(value: ISODateString | Date, opts?: Intl.DateTimeFormatOptions) {
  return toDate(value).toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    ...opts,
  });
}

export function formatDateShort(value: ISODateString | Date) {
  return toDate(value).toLocaleDateString(undefined, { month: "short", day: "2-digit" });
}

export function formatTime(value: ISODateString | Date) {
  return toDate(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(value: ISODateString | Date) {
  return toDate(value).toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toIsoDate(value: ISODateString | Date) {
  return toDate(value).toISOString().slice(0, 10);
}

export function relativeTime(value: ISODateString | Date) {
  const diff = Date.now() - toDate(value).getTime();
  const abs = Math.abs(diff);
  const suffix = diff >= 0 ? "ago" : "from now";
  const mins = Math.round(abs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ${suffix}`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ${suffix}`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ${suffix}`;
  return `${Math.round(days / 30)}mo ${suffix}`;
}

export function formatDuration(ms: number) {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${String(m % 60).padStart(2, "0")}m`;
}

export function formatSeconds(seconds: number) {
  return formatDuration(seconds * 1000);
}

export function formatBytes(bytes: number, fractionDigits?: number) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  const digits = fractionDigits ?? (value < 10 && i > 0 ? 1 : 0);
  return `${value.toFixed(digits)} ${units[i]}`;
}

export function formatNumber(value: number, opts?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1, ...opts }).format(value);
}

export function formatCompactNumber(value: number) {
  return formatNumber(value, { notation: "compact" });
}

export function formatPercent(value: number, fractionDigits = 0) {
  return `${value.toFixed(fractionDigits)}%`;
}

export function formatDelta(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatNumber(value)}`;
}

export function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function truncate(value: string, max = 64) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export const dateFormats = DATE_FORMATS;
