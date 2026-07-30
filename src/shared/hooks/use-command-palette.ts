import { useCallback, useState } from "react";
import { useKeyboardShortcuts } from "./use-keyboard-shortcuts";

/**
 * Headless command-palette state. The existing palette UI stays untouched;
 * future modules use this hook to open it and register their own commands.
 */
export interface CommandDefinition {
  id: string;
  label: string;
  group?: string;
  keywords?: string[];
  shortcut?: string;
  run: () => void;
}

export function useCommandPalette(commands: CommandDefinition[] = []) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useKeyboardShortcuts([
    { combo: "mod+k", description: "Open command palette", allowInInput: true, handler: () => setOpen((o) => !o) },
  ]);

  const runCommand = useCallback(
    (id: string) => {
      commands.find((c) => c.id === id)?.run();
      setOpen(false);
      setQuery("");
    },
    [commands],
  );

  const filtered = query
    ? commands.filter((c) =>
        [c.label, c.group ?? "", ...(c.keywords ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
      )
    : commands;

  return { open, setOpen, query, setQuery, commands: filtered, runCommand } as const;
}
