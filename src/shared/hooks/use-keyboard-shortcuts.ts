import { useEffect, useMemo, useRef } from "react";

export interface ShortcutDefinition {
  /** e.g. "mod+k", "shift+?", "g p", "escape" */
  combo: string;
  description?: string;
  handler: (event: KeyboardEvent) => void;
  /** Allow the shortcut while an input/textarea is focused. */
  allowInInput?: boolean;
  preventDefault?: boolean;
}

const isEditable = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT" ||
    el.isContentEditable
  );
};

function matches(event: KeyboardEvent, combo: string) {
  const parts = combo.toLowerCase().split("+");
  const key = parts[parts.length - 1];
  const needMod = parts.includes("mod");
  const needShift = parts.includes("shift");
  const needAlt = parts.includes("alt");
  const mod = event.metaKey || event.ctrlKey;
  if (needMod !== mod) return false;
  if (needShift !== event.shiftKey) return false;
  if (needAlt !== event.altKey) return false;
  return event.key.toLowerCase() === key;
}

/** Registers keyboard shortcuts for the lifetime of the calling component. */
export function useKeyboardShortcuts(shortcuts: ShortcutDefinition[], enabled = true) {
  const ref = useRef(shortcuts);
  ref.current = shortcuts;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      for (const shortcut of ref.current) {
        if (!shortcut.allowInInput && isEditable(event.target)) continue;
        if (!matches(event, shortcut.combo)) continue;
        if (shortcut.preventDefault !== false) event.preventDefault();
        shortcut.handler(event);
        break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);

  return useMemo(
    () => shortcuts.filter((s) => s.description).map((s) => ({ combo: s.combo, description: s.description! })),
    [shortcuts],
  );
}
