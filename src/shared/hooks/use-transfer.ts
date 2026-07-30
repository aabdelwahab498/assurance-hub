import { useCallback, useState } from "react";
import { ExportFormat } from "@/shared/enums";
import { downloadBlob, exportFileName } from "@/shared/utils/file";

/** Wraps any contract-provided export function with pending/error state. */
export function useExport(exporter: (format: ExportFormat) => Promise<Blob>) {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const run = useCallback(
    async (baseName: string, format: ExportFormat = ExportFormat.Csv) => {
      setIsExporting(true);
      setError(null);
      try {
        const blob = await exporter(format);
        downloadBlob(blob, exportFileName(baseName, format));
        return true;
      } catch (e) {
        setError(e instanceof Error ? e : new Error("Export failed"));
        return false;
      } finally {
        setIsExporting(false);
      }
    },
    [exporter],
  );

  return { exportAs: run, isExporting, error } as const;
}

export interface ImportResult<T> {
  rows: T[];
  fileName: string;
}

/** Reads a file client-side and hands the parsed payload to the caller. */
export function useImport<T>(parse: (content: string, file: File) => T[] | Promise<T[]>) {
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [result, setResult] = useState<ImportResult<T> | null>(null);

  const importFile = useCallback(
    async (file: File) => {
      setIsImporting(true);
      setError(null);
      try {
        const rows = await parse(await file.text(), file);
        const next = { rows, fileName: file.name };
        setResult(next);
        return next;
      } catch (e) {
        setError(e instanceof Error ? e : new Error("Import failed"));
        return null;
      } finally {
        setIsImporting(false);
      }
    },
    [parse],
  );

  return { importFile, isImporting, error, result, reset: () => setResult(null) } as const;
}
