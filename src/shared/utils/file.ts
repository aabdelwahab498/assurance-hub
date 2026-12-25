/** Export, file and download helpers shared by every module. */
import { ExportFormat } from "@/shared/enums";

export const exportMimeTypes: Record<ExportFormat, string> = {
  [ExportFormat.Csv]: "text/csv;charset=utf-8",
  [ExportFormat.Json]: "application/json",
  [ExportFormat.Pdf]: "application/pdf",
  [ExportFormat.Xlsx]: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  [ExportFormat.Html]: "text/html",
  [ExportFormat.Markdown]: "text/markdown;charset=utf-8",
  [ExportFormat.Sarif]: "application/sarif+json",
  [ExportFormat.JUnit]: "application/xml",
};

export function escapeCsvValue(value: unknown) {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: { key: keyof T & string; header: string }[],
) {
  const header = columns.map((c) => escapeCsvValue(c.header)).join(",");
  const body = rows.map((row) => columns.map((c) => escapeCsvValue(row[c.key])).join(","));
  return [header, ...body].join("\n");
}

export function toCsvBlob<T extends Record<string, unknown>>(
  rows: T[],
  columns: { key: keyof T & string; header: string }[],
) {
  return new Blob([toCsv(rows, columns)], { type: exportMimeTypes[ExportFormat.Csv] });
}

export function toJsonBlob(data: unknown) {
  return new Blob([JSON.stringify(data, null, 2)], { type: exportMimeTypes[ExportFormat.Json] });
}

export function downloadBlob(blob: Blob, filename: string) {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function exportFileName(base: string, format: ExportFormat, date = new Date()) {
  return `${base}-${date.toISOString().slice(0, 10)}.${format}`;
}

export function fileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index === -1 ? "" : fileName.slice(index + 1).toLowerCase();
}

export function isImageFile(fileName: string) {
  return ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"].includes(fileExtension(fileName));
}

export function isVideoFile(fileName: string) {
  return ["mp4", "webm", "mov"].includes(fileExtension(fileName));
}

export function isTextFile(fileName: string) {
  return ["txt", "log", "json", "xml", "yaml", "yml", "md", "csv", "sarif"].includes(
    fileExtension(fileName),
  );
}

export async function readFileAsText(file: File) {
  return await file.text();
}
